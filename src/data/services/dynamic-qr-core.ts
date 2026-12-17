import '@tanstack/react-start/server-only'

import { PLANS } from '@/constants/plans'
import { visibleViews } from '@/data/models/IQRs'
import { QRs } from '@/data/models/QRs'
import { User } from '@/data/models/Users'
import { generateQr } from '@/utils/generate-qr'
import { getWorkerUrl } from '@/utils/get-worker-url'
import { aliasPattern, destination } from '@/utils/short-link'
import { changeQR, createQR, migrateQR, repairPending } from './qr-db-service'
import {
  checkCanCreateQR,
  checkCanEnableQR,
  getPlanLimits,
  type QuotaError,
} from './quota-service'

export type QuotaResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: QuotaError; limit: number }
  | { ok: false; error: 'failed' | 'unauthorized' }

/** Errors whose message is safe to show to API clients. */
export class QRUserError extends Error {}

export class QRQuotaError extends QRUserError {
  constructor(
    public readonly code: QuotaError,
    public readonly limit: number,
  ) {
    super(
      `${code === 'enabled_limit' ? 'Active' : 'Total'} QR quota limit reached (${limit}).`,
    )
  }
}

function validateUrl(url: string, key = '') {
  if (!destination(url, getWorkerUrl(key), { preventChains: true })) {
    throw new QRUserError('Enter a valid HTTP or HTTPS URL.')
  }
}

async function owned(key: string, uid: string) {
  if (!uid || !aliasPattern.test(key)) throw new QRUserError('Unauthorized')
  const qr = await QRs.getByAlias(key)
  if (!qr || qr.userId !== uid)
    throw new QRUserError('QR not found or unauthorized')
  await repairPending(uid, key)
  return qr
}

export async function getOwnedQR(key: string, uid: string) {
  return migrateQR(await owned(key, uid))
}

export async function createDynamicQRForUser(uid: string, url: string) {
  if (!uid) throw new QRUserError('Unauthorized')
  validateUrl(url)
  const quota = await checkCanCreateQR(uid)
  if (!quota.ok) throw new QRQuotaError(quota.error, quota.limit)

  const { alias: key } = await createQR(uid, url)
  const shortUrl = getWorkerUrl(key)
  return { key, shortUrl, destinationUrl: url, svg: await generateQr(shortUrl) }
}

export async function getActiveQrLimitForUser(uid: string) {
  const { enabled } = await getPlanLimits(uid)
  return Number.isFinite(enabled) ? enabled : null
}

export async function updateDynamicQRUrlForUser(
  uid: string,
  key: string,
  url: string,
) {
  validateUrl(url, key)
  await changeQR(await owned(key, uid), { destinationUrl: url })
  return true
}

export async function listDynamicQRsForUser(uid: string) {
  if (!uid) throw new QRUserError('Unauthorized')
  await repairPending(uid)
  const qrs = await QRs.getLinksByUser(uid)
  const ownedLinks = qrs.filter((qr) => qr.userId === uid)
  // Bound publication traffic on the first load of a large legacy account.
  const result = []
  for (let i = 0; i < ownedLinks.length; i += 8) {
    result.push(
      ...(await Promise.all(ownedLinks.slice(i, i + 8).map(migrateQR))),
    )
  }
  return result
}

export async function setViewTrackingForUser(
  uid: string,
  key: string,
  enabled: boolean,
) {
  await changeQR(await owned(key, uid), { viewsEnabled: enabled })
  return true
}

export async function deleteDynamicQRForUser(uid: string, key: string) {
  await changeQR(await owned(key, uid), null)
  return true
}

export async function disableDynamicQRForUser(uid: string, key: string) {
  await changeQR(await owned(key, uid), { disabled: true })
  return true
}

export async function enableDynamicQRForUser(uid: string, key: string) {
  const qr = await owned(key, uid)
  if (qr.disabled) {
    const quota = await checkCanEnableQR(uid)
    if (!quota.ok) throw new QRQuotaError(quota.error, quota.limit)
  }
  await changeQR(qr, { disabled: false })
  return null
}

export async function getPlanUsageForUser(uid: string) {
  if (!uid) throw new QRUserError('Unauthorized')
  const [plan, counts] = await Promise.all([
    User.getPlan(uid),
    QRs.countByUser(uid),
  ])
  const limits = PLANS[plan]
  return {
    plan,
    enabled: counts.enabled,
    total: counts.total,
    limits: {
      enabled: Number.isFinite(limits.enabled) ? limits.enabled : null,
      total: Number.isFinite(limits.total) ? limits.total : null,
    },
  }
}

export function qrDetails(qr: Awaited<ReturnType<typeof getOwnedQR>>) {
  return {
    key: qr.alias,
    shortUrl: getWorkerUrl(qr.alias),
    destinationUrl: qr.destinationUrl,
    disabled: qr.disabled,
    views: visibleViews(qr),
    createdAt: qr.createdAt.toDate().toISOString(),
  }
}
