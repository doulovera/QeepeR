import '@tanstack/react-start/server-only'

import {
  ApiKeyError,
  createApiKeyForUser,
  deleteRevokedApiKeyForUser,
  listApiKeysForUser,
  revokeApiKeyForUser,
} from '@/data/services/api-key-service'
import { getSessionUser } from '@/data/services/session-service'

async function withUser<T>(action: (uid: string) => Promise<T>) {
  const user = await getSessionUser()
  if (!user) return { ok: false, error: 'unauthorized' } as const
  try {
    return { ok: true, data: await action(user.uid) } as const
  } catch (error) {
    return {
      ok: false,
      error: error instanceof ApiKeyError ? error.code : 'failed',
    } as const
  }
}

export async function getProfile() {
  const user = await getSessionUser()
  if (!user) return null
  const apiKeys = await listApiKeysForUser(user.uid).catch((error) => {
    console.error(error)
    return null
  })
  return { user, apiKeys }
}

export async function createApiKey(name: string) {
  return withUser((uid) => createApiKeyForUser(uid, name))
}

export async function listApiKeys() {
  return withUser(listApiKeysForUser)
}

export async function revokeApiKey(id: string) {
  return withUser((uid) => revokeApiKeyForUser(uid, id))
}

export async function removeRevokedApiKey(id: string) {
  return withUser((uid) => deleteRevokedApiKeyForUser(uid, id))
}
