import '@tanstack/react-start/server-only'

import { type ClientIQRS, visibleViews } from '@/data/models/IQRs'
import {
  createDynamicQRForUser,
  deleteDynamicQRForUser,
  disableDynamicQRForUser,
  enableDynamicQRForUser,
  getActiveQrLimitForUser,
  listDynamicQRsForUser,
  QRQuotaError,
  type QuotaResult,
  updateDynamicQRUrlForUser,
} from '@/data/services/dynamic-qr-core'
import { setViewTrackingForUser } from '@/data/services/qr-views'
import { getSessionUser } from '@/data/services/session-service'
import { generateQr } from '@/utils/generate-qr'
import { getWorkerUrl } from '@/utils/get-worker-url'

export type { QuotaResult } from '@/data/services/dynamic-qr-core'

async function withUser<T>(action: (uid: string) => Promise<T>, fallback: T) {
  try {
    const user = await getSessionUser()
    if (!user) throw new Error('Unauthorized')
    return await action(user.uid)
  } catch (error) {
    console.error(error)
    return fallback
  }
}

async function withQuota<T>(
  action: (uid: string) => Promise<T>,
): Promise<QuotaResult<T>> {
  try {
    const user = await getSessionUser()
    if (!user) return { ok: false, error: 'unauthorized' }
    return { ok: true, data: await action(user.uid) }
  } catch (error) {
    if (error instanceof QRQuotaError) {
      return { ok: false, error: error.code, limit: error.limit }
    }
    console.error(error)
    return { ok: false, error: 'failed' }
  }
}

async function listClientQrs(uid: string): Promise<ClientIQRS[]> {
  const qrs = await listDynamicQRsForUser(uid)
  return Promise.all(
    qrs.map(async ({ createdAt, ...item }) => {
      const shortUrl = getWorkerUrl(item.alias)
      return {
        ...item,
        views: visibleViews(item),
        createdAt: createdAt?.toDate().toISOString() ?? '',
        shortUrl,
        svg: await generateQr(shortUrl, { margin: 4 }),
      }
    }),
  )
}

const orNull = <T>(promise: Promise<T>) =>
  promise.catch((error) => {
    console.error(error)
    return null
  })

export async function getQrDashboard() {
  const user = await getSessionUser()
  if (!user) return null
  const [list, activeLimit] = await Promise.all([
    orNull(listClientQrs(user.uid)),
    orNull(getActiveQrLimitForUser(user.uid)),
  ])
  return { list, activeLimit }
}

export async function createDynamicQR(
  url: string,
): Promise<QuotaResult<{ alias: string; shortUrl: string }>> {
  return withQuota(async (uid) => {
    const { key } = await createDynamicQRForUser(uid, url)
    return { alias: key, shortUrl: getWorkerUrl(key) }
  })
}

export async function updateUrlDynamicQR(key: string, url: string) {
  return withUser((uid) => updateDynamicQRUrlForUser(uid, key, url), false)
}

export async function deleteDynamicQR(key: string) {
  return withUser((uid) => deleteDynamicQRForUser(uid, key), false)
}

export async function disableDynamicQR(key: string) {
  return withUser((uid) => disableDynamicQRForUser(uid, key), false)
}

export async function enableDynamicQR(key: string): Promise<QuotaResult<null>> {
  return withQuota((uid) => enableDynamicQRForUser(uid, key))
}

export async function setViewTracking(key: string, enabled: boolean) {
  return withUser((uid) => setViewTrackingForUser(uid, key, enabled), false)
}
