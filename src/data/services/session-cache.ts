import 'server-only'

import { createHash } from 'node:crypto'
import type { DecodedIdToken } from 'firebase-admin/auth'

const SESSION_CACHE_TTL_MS = 60_000
const SESSION_CACHE_MAX = 2048

type CacheEntry = {
  user: DecodedIdToken
  expiresAt: number
}

const verifiedCache = new Map<string, CacheEntry>()
const inFlight = new Map<string, Promise<DecodedIdToken | false>>()

function hashCookie(cookie: string): string {
  return createHash('sha256').update(cookie).digest('hex')
}

export function getCachedSession(cookie: string): DecodedIdToken | undefined {
  const key = hashCookie(cookie)
  const entry = verifiedCache.get(key)
  if (!entry) return undefined
  if (Date.now() >= entry.expiresAt) {
    verifiedCache.delete(key)
    return undefined
  }
  return entry.user
}

export function setCachedSession(cookie: string, user: DecodedIdToken): void {
  const key = hashCookie(cookie)
  const tokenExpiryMs =
    typeof user.exp === 'number'
      ? user.exp * 1000
      : Date.now() + SESSION_CACHE_TTL_MS
  const expiresAt = Math.min(Date.now() + SESSION_CACHE_TTL_MS, tokenExpiryMs)
  if (expiresAt <= Date.now()) return

  if (verifiedCache.size >= SESSION_CACHE_MAX) {
    const oldest = verifiedCache.keys().next().value
    if (oldest !== undefined) verifiedCache.delete(oldest)
  }
  verifiedCache.set(key, { user, expiresAt })
}

export function invalidateCachedSession(cookie: string | undefined): void {
  if (!cookie) return
  const key = hashCookie(cookie)
  verifiedCache.delete(key)
  inFlight.delete(key)
}

export function deduplicateSessionVerify(
  cookie: string,
  verify: () => Promise<DecodedIdToken | false>,
): Promise<DecodedIdToken | false> {
  const cached = getCachedSession(cookie)
  if (cached) return Promise.resolve(cached)

  const key = hashCookie(cookie)
  const pending = inFlight.get(key)
  if (pending) return pending

  const promise = verify()
    .then((result) => {
      if (result) setCachedSession(cookie, result)
      return result
    })
    .finally(() => {
      inFlight.delete(key)
    })

  inFlight.set(key, promise)
  return promise
}
