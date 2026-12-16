import { redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import {
  createApiKey as createApiKeyAction,
  getProfile as getProfileAction,
  listApiKeys as listApiKeysAction,
  removeRevokedApiKey as removeRevokedApiKeyAction,
  revokeApiKey as revokeApiKeyAction,
} from '@/data/actions/api-key-actions'

export const getProfile = createServerFn().handler(async () => {
  const profile = await getProfileAction()
  if (!profile) throw redirect({ to: '/' })
  return profile
})

export const listApiKeys = createServerFn().handler(() => listApiKeysAction())

export const createApiKey = createServerFn({ method: 'POST' })
  .validator(z.string())
  .handler(({ data }) => createApiKeyAction(data))

export const revokeApiKey = createServerFn({ method: 'POST' })
  .validator(z.string())
  .handler(({ data }) => revokeApiKeyAction(data))

export const removeRevokedApiKey = createServerFn({ method: 'POST' })
  .validator(z.string())
  .handler(({ data }) => removeRevokedApiKeyAction(data))
