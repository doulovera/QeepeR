import {
  aliasPattern,
  destination,
  type RedirectMetadata,
} from '../../src/utils/short-link'
import type { QeeperCtx } from '../types'

export async function readRedirect(c: QeeperCtx, key: string) {
  if (!aliasPattern.test(key)) return null
  const { value, metadata } =
    await c.env.KV.getWithMetadata<RedirectMetadata>(key)
  const url = destination(value, new URL(`/${key}`, c.req.url).href)
  return url ? { url, metadata } : null
}

// Only pre-migration links need the old second KV key.
export async function legacyViews(c: QeeperCtx, key: string) {
  const value = await c.env.KV.get(`views:${key}`)
  if (value === 'on') return 0
  const count = value && /^\d+$/.test(value) ? Number(value) : null
  return Number.isSafeInteger(count) ? count : null
}

// The callback carries the Worker credential. Reject insecure configuration
// before accepting an opt-in or issuing any outbound request.
export function callbackUrl(c: QeeperCtx) {
  try {
    const url = new URL(c.env.VIEWS_URL ?? '')
    if (url.username || url.password) return null
    if (
      url.protocol === 'https:' ||
      (url.protocol === 'http:' &&
        ['localhost', '127.0.0.1'].includes(url.hostname))
    ) {
      return url.href
    }
  } catch {
    // The callback is optional for redirect-only installations.
  }
  return null
}

export async function requestViews(
  c: QeeperCtx,
  key: string,
  metadata: RedirectMetadata | null,
  record: boolean,
) {
  const legacy =
    metadata && metadata.version !== 'legacy' ? null : await legacyViews(c, key)
  if (record && !metadata && legacy === null) return null
  const url = callbackUrl(c)
  if (!url) {
    if (!record && !metadata?.viewsEnabled) return legacy
    throw new Error('Invalid or missing VIEWS_URL')
  }
  const response = await fetch(url, {
    method: 'POST',
    redirect: 'manual',
    headers: {
      Authorization: `Bearer ${c.env.TOKEN_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      key,
      record,
      legacyViews: legacy,
      version: metadata?.version,
    }),
  })
  if (!response.ok) throw new Error(`View request failed (${response.status})`)
  const result: { views: number | null } = await response.json()
  if (
    result.views !== null &&
    (!Number.isSafeInteger(result.views) || result.views < 0)
  )
    throw new Error('Invalid view count')
  return result.views
}

// CUBOT is an Android phone manufacturer.
const previewAgent =
  /(?<!\bcu)bot\b|crawler|spider|facebookexternalhit|whatsapp|slack-imgproxy|linkpreview|discordbot|telegrambot|skypeuripreview|preview\b|mastodon|viber|embedly|iframely|vkshare/i

export function shouldCount(c: QeeperCtx) {
  return (
    c.req.method === 'GET' &&
    !previewAgent.test(c.req.header('User-Agent') ?? '') &&
    !['Sec-Purpose', 'Purpose', 'X-Purpose', 'X-Moz'].some((header) =>
      /prefetch|prerender|preview/i.test(c.req.header(header) ?? ''),
    )
  )
}
