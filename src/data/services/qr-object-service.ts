import '@tanstack/react-start/server-only'

import { setTimeout as delay } from 'node:timers/promises'
import type { IQRs } from '@/data/models/IQRs'
import { workerEnv } from '@/lib/env'
import { getWorkerUrl } from '@/utils/get-worker-url'
import { aliasPattern, destination } from '@/utils/short-link'

async function workerRequest(key: string, path: string, init: RequestInit) {
  if (!aliasPattern.test(key)) throw new Error('Invalid alias')
  const { url, token } = workerEnv()
  const response = await fetch(`${url}/code/${key}${path}`, {
    ...init,
    signal: AbortSignal.timeout(5000),
    redirect: 'manual',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })
  if (!response.ok)
    throw new Error(`Worker request failed (${response.status})`)
  return response.json()
}

export async function readLegacyViews(key: string): Promise<number | null> {
  const { views } = await workerRequest(key, '/legacy', { method: 'GET' })
  if (views === null || (Number.isSafeInteger(views) && views >= 0))
    return views
  throw new Error('Invalid legacy counter')
}

export async function publishRedirect(key: string, qr: IQRs | null) {
  // Early links were saved without validation. The Worker never serves an
  // unsupported destination and rejects publishing it, so remove the redirect.
  // Otherwise its reservation could never clear and the owner could not fix it.
  const active =
    qr && !qr.disabled && destination(qr.destinationUrl, getWorkerUrl(key))
  // Both operations replace the entire state. Retrying a lost reply is safe.
  const write = () =>
    !active
      ? workerRequest(key, '', { method: 'DELETE' })
      : workerRequest(key, '/config', {
          method: 'PUT',
          body: JSON.stringify({
            destinationUrl: qr.destinationUrl,
            version: qr.version ?? 'legacy',
            viewsEnabled: qr.viewsEnabled ?? qr.views != null,
          }),
        })
  try {
    await write()
  } catch {
    // KV can throttle successive writes to one alias within one second.
    await delay(1100)
    await write()
  }
}
