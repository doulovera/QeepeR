import '@tanstack/react-start/server-only'

import { randomBytes, randomUUID } from 'node:crypto'
import { Timestamp } from 'firebase-admin/firestore'
import type { IQRs } from '@/data/models/IQRs'
import { QRs } from '@/data/models/QRs'
import { adminDb } from '@/lib/firebase/admin'
import { publishRedirect, readLegacyViews } from './qr-object-service'

// A short-lived reservation serializes publishers and survives process crashes.
// Firestore remains the last committed state until the Worker acknowledges.
const pending = () => adminDb().collection('qrSync')
const lease = (uid: string, token: string) => ({
  uid,
  token,
  expires: Date.now() + 60_000,
})

async function restore(key: string, token: string) {
  const lock = pending().doc(key)
  const current = await QRs.getByAlias(key)
  if (
    current &&
    !current.version &&
    current.viewsEnabled == null &&
    current.views == null
  ) {
    current.views = await readLegacyViews(key)
  }
  await publishRedirect(key, current)
  await adminDb().runTransaction(async (tx) => {
    if ((await tx.get(lock)).data()?.token === token) tx.delete(lock)
  })
}

/** Recover abandoned publications on owner list, detail or edit requests. */
export async function repairPending(uid: string, key?: string) {
  const jobs = key
    ? [await pending().doc(key).get()]
    : (await pending().where('uid', '==', uid).get()).docs
  for (const job of jobs) {
    const prior = job.data()
    if (prior?.uid !== uid || prior.expires > Date.now()) continue
    const token = randomUUID()
    const lock = pending().doc(job.id)
    const claimed = await adminDb().runTransaction(async (tx) => {
      const data = (await tx.get(lock)).data()
      if (data?.uid !== uid || data.expires > Date.now()) return false
      tx.set(lock, lease(uid, token))
      return true
    })
    if (claimed) await restore(job.id, token).catch(console.error)
  }
}

type Changes = Partial<
  Pick<IQRs, 'destinationUrl' | 'disabled' | 'viewsEnabled'>
>

/** A missing previous document means creation. A null patch means deletion. */
async function commit(
  key: string,
  uid: string,
  previous: IQRs | null,
  changes: Changes | null,
) {
  const ref = QRs.collection().doc(key)
  const lock = pending().doc(key)
  const token = randomUUID()
  const reserved = await adminDb().runTransaction(async (tx) => {
    const data = (await tx.get(ref)).data()
    const busy = (await tx.get(lock)).exists
    if (!previous && (data || busy)) return false
    if (
      busy ||
      (previous && (data?.userId !== uid || data.version !== previous.version))
    ) {
      throw new Error('QR changed during update')
    }
    tx.create(lock, lease(uid, token))
    return true
  })
  if (!reserved) return false

  try {
    const next: IQRs | null = changes && {
      alias: key,
      userId: uid,
      createdAt: Timestamp.now(),
      disabled: false,
      destinationUrl: '',
      views: null,
      viewsEnabled: false,
      ...previous,
      ...changes,
      version: token,
    }
    if (changes && next && previous && !previous.version) {
      next.views =
        previous.views ??
        (previous.viewsEnabled == null ? await readLegacyViews(key) : null)
      next.viewsEnabled =
        changes.viewsEnabled ?? previous.viewsEnabled ?? next.views != null
    }
    if (next?.viewsEnabled) next.views ??= 0

    if (!previous?.version || !previous.disabled || !next?.disabled) {
      await publishRedirect(key, next)
    }
    await adminDb().runTransaction(async (tx) => {
      const reservation = (await tx.get(lock)).data()
      const data = (await tx.get(ref)).data()
      if (
        reservation?.token !== token ||
        (previous &&
          (data?.userId !== uid || data.version !== previous.version))
      ) {
        throw new Error('QR reservation expired')
      }
      const index = QRs.userLinksCollection(uid).doc(key)
      if (!next) {
        tx.delete(ref)
        tx.delete(index)
      } else {
        // Preserve any views recorded during publication.
        next.views = data?.views ?? next.views
        const { alias, ...fields } = next
        if (previous) {
          tx.update(ref, {
            ...changes,
            version: token,
            views: next.views,
            viewsEnabled: next.viewsEnabled,
          })
        } else {
          tx.create(ref, fields)
          tx.set(index, { alias })
        }
      }
      tx.delete(lock)
    })
    return next
  } catch (error) {
    // If a commit succeeded but its response was lost, the lock is already gone.
    if ((await lock.get()).data()?.token === token) {
      await restore(key, token).catch(console.error)
    }
    throw error
  }
}

export async function createQR(uid: string, destinationUrl: string) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const key = randomBytes(12).toString('base64url')
    const qr = await commit(key, uid, null, { destinationUrl })
    if (qr) return qr
  }
  throw new Error('Could not reserve a unique alias')
}

export function changeQR(qr: IQRs, changes: Changes | null) {
  return commit(qr.alias, qr.userId, qr, changes)
}

export async function migrateQR(qr: IQRs) {
  if (qr.version) return qr
  try {
    return (await changeQR(qr, {})) || qr
  } catch (error) {
    // An unavailable Worker or a concurrent first read must not hide the list.
    console.error('Failed to migrate QR', error)
    const latest = await QRs.getByAlias(qr.alias)
    return latest?.userId === qr.userId ? latest : qr
  }
}
