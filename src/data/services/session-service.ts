import '@tanstack/react-start/server-only'

import {
  deleteCookie,
  getCookie,
  setCookie,
} from '@tanstack/react-start/server'

import { isProduction } from '@/lib/env'
import { adminAuth } from '@/lib/firebase/admin'

const COOKIE_NAME = '__session'
const SESSION_DURATION_MS = 5 * 24 * 60 * 60 * 1000
const ENDED_SESSION_CODES = [
  'auth/session-cookie-expired',
  'auth/session-cookie-revoked',
  'auth/argument-error',
  'auth/user-disabled',
]

export type SessionUser = {
  uid: string
  email?: string
  name?: string
  picture?: string
}

const cookieOptions = () =>
  ({
    httpOnly: true,
    secure: isProduction(),
    sameSite: 'lax',
    path: '/',
  }) as const

const errorCode = (error: unknown) =>
  (error as { code?: string } | null)?.code ?? ''

export async function createSession(idToken: string) {
  const sessionCookie = await adminAuth().createSessionCookie(idToken, {
    expiresIn: SESSION_DURATION_MS,
  })
  setCookie(COOKIE_NAME, sessionCookie, {
    ...cookieOptions(),
    maxAge: SESSION_DURATION_MS / 1000,
  })
}

export function endSession() {
  deleteCookie(COOKIE_NAME, cookieOptions())
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookie = getCookie(COOKIE_NAME)
  if (!cookie) return null

  try {
    const token = await adminAuth().verifySessionCookie(cookie, true)
    return {
      uid: token.uid,
      email: token.email,
      name: typeof token.name === 'string' ? token.name : undefined,
      picture: token.picture,
    }
  } catch (error) {
    if (ENDED_SESSION_CODES.includes(errorCode(error))) endSession()
    else console.error(error)
    return null
  }
}
