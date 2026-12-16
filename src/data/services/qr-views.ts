import '@tanstack/react-start/server-only'

import { timingSafeEqual } from 'node:crypto'
import { z } from 'zod'

import { QRs } from '@/data/models/QRs'
import { workerEnv } from '@/lib/env'
import { adminDb } from '@/lib/firebase/admin'
import { getOwnedQR } from './dynamic-qr-core'
import { setWorkerViewTracking } from './qr-object-service'

const viewRequest = z.object({
  key: z.string().regex(/^[A-Za-z0-9_-]{1,128}$/),
  record: z.boolean(),
  legacyViews: z.number().int().nonnegative().nullable(),
})

/** Check ownership in the same transaction as the setting change. */
export async function setViewTrackingForUser(
  uid: string,
  key: string,
  enabled: boolean,
) {
  await getOwnedQR(key, uid)
  const ref = QRs.collection().doc(key)
  const previous = await setWorkerViewTracking(key, enabled)
  try {
    await adminDb().runTransaction(async (tx) => {
      const qr = (await tx.get(ref)).data()
      if (!qr || qr.userId !== uid) throw new Error('QR unavailable')
      tx.update(ref, {
        viewsEnabled: enabled,
        views: qr.views ?? previous.legacyViews ?? 0,
      })
    })
    return true
  } catch (error) {
    if (previous.enabled !== enabled) {
      await setWorkerViewTracking(key, previous.enabled, previous.legacyViews)
    }
    throw error
  }
}

async function getViews({
  key,
  record,
  legacyViews,
}: z.infer<typeof viewRequest>) {
  const ref = QRs.collection().doc(key)
  return adminDb().runTransaction(async (tx) => {
    const qr = (await tx.get(ref)).data()
    if (!qr) return null

    // Older links used a numeric counter (including zero) as the opt-in.
    // Once configured in Firestore, a stale KV value must never re-enable it.
    const total = qr.views ?? legacyViews
    const enabled = qr.viewsEnabled ?? total != null
    if (!enabled) return null
    const views = total ?? 0
    if (!record || qr.disabled) return views
    tx.update(ref, { views: views + 1 })
    return views + 1
  })
}

export async function handleViewRequest(request: Request) {
  const expected = Buffer.from(`Bearer ${workerEnv().token}`)
  const auth = Buffer.from(request.headers.get('authorization') ?? '')
  if (auth.length !== expected.length || !timingSafeEqual(auth, expected)) {
    return new Response(null, { status: 401 })
  }

  const input = viewRequest.safeParse(await request.json().catch(() => null))
  if (!input.success) return new Response(null, { status: 400 })
  return Response.json(
    { views: await getViews(input.data) },
    {
      headers: { 'Cache-Control': 'no-store' },
    },
  )
}
