import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import {
  createSession,
  endSession,
  getSessionUser,
} from '@/data/services/session-service'
import { getRequestLocale } from '@/i18n/server'

export const getSession = createServerFn().handler(async () => ({
  locale: getRequestLocale(),
  user: await getSessionUser(),
}))

export const signIn = createServerFn({ method: 'POST' })
  .validator(z.string().min(1))
  .handler(({ data }) => createSession(data))

export const signOut = createServerFn({ method: 'POST' }).handler(() =>
  endSession(),
)
