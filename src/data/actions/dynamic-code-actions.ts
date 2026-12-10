'use server'

import type { ClientIQRS } from '@/data/models/IQRs'
import { getUserMe } from '@/data/services/get-user-me-service'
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
import { generateQrSync } from '@/utils/generate-qr'
import { getWorkerUrl } from '@/utils/get-worker-url'
import { transformTimestamp } from '@/utils/transform-timestamp'

export type { QuotaResult } from '@/data/services/dynamic-qr-core'

async function withUser<T>(action: (uid: string) => Promise<T>, fallback: T) {
  try {
    const user = await getUserMe()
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
  return withUser<QuotaResult<T>>(
    async (uid) => {
      try {
        return { ok: true, data: await action(uid) }
      } catch (error) {
        if (error instanceof QRQuotaError) {
          return { ok: false, error: error.code, limit: error.limit }
        }
        throw error
      }
    },
    { ok: false, error: 'failed' },
  )
}

export async function createDynamicQR(
  url: string,
): Promise<QuotaResult<string>> {
  return withQuota(async (uid) => (await createDynamicQRForUser(uid, url)).svg)
}

/** Creates a dynamic QR and returns the full client card payload to avoid a page refresh. */
export async function createDynamicQRItem(
  url: string,
): Promise<QuotaResult<ClientIQRS>> {
  return withQuota(async (uid) => {
    const created = await createDynamicQRForUser(uid, url)
    return {
      alias: created.key,
      destinationUrl: created.destinationUrl,
      userId: uid,
      disabled: false,
      views: null,
      createdAt: new Date().toString(),
      shortUrl: created.shortUrl,
      svg: created.svg,
    }
  })
}

/** null means unlimited (or a failed lookup), as before. */
export async function getActiveQrLimit() {
  return withUser<number | null>(getActiveQrLimitForUser, null)
}

export async function updateUrlDynamicQR(key: string, url: string) {
  return withUser((uid) => updateDynamicQRUrlForUser(uid, key, url), false)
}

export async function listDynamicQRs() {
  return withUser(async (uid) => {
    const qrs = await listDynamicQRsForUser(uid)
    return qrs.map((item) => {
      const shortUrl = getWorkerUrl(item.alias)
      return {
        ...item,
        createdAt: transformTimestamp(item.createdAt),
        shortUrl,
        svg: generateQrSync(shortUrl),
      }
    })
  }, null)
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
