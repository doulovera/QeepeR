import '@tanstack/react-start/server-only'

import { workerEnv } from '@/lib/env'

const PATH = '/code'

type CreateWorkerQRResponse = {
  success: boolean
  key: string
  url: string
}

async function workerRequest(
  method: 'POST' | 'PUT' | 'DELETE',
  path: string,
  body?: Record<string, unknown>,
) {
  const { url, token } = workerEnv()
  const response = await fetch(`${url}${PATH}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) throw response
  return response.json()
}

export async function createWorkerQR(
  url: string,
  override: { key: string } | null = null,
): Promise<CreateWorkerQRResponse | null> {
  try {
    return await workerRequest('POST', '/create', { url, key: override?.key })
  } catch (error) {
    console.error(error)
    return null
  }
}

export async function updateUrlWorkerQR(key: string, url: string) {
  try {
    return await workerRequest('PUT', `/${key}/url`, { url })
  } catch (error) {
    console.error(error)
    return null
  }
}

export async function deleteWorkerQR(
  key: string,
): Promise<'deleted' | 'missing' | null> {
  try {
    await workerRequest('DELETE', `/${key}`)
    return 'deleted'
  } catch (error) {
    if (error instanceof Response && error.status === 404) return 'missing'
    console.error(error)
    return null
  }
}

export async function setWorkerViewTracking(
  key: string,
  enabled: boolean,
  legacyViews?: number | null,
): Promise<{ enabled: boolean; legacyViews: number | null }> {
  const result = await workerRequest('PUT', `/${key}/views`, {
    enabled,
    legacyViews,
  })
  return result.previous
}
