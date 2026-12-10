import { invalidateCachedSession } from '@/data/services/session-cache'
import {
  deleteCookieSession,
  getSessionFromCookies,
} from '@/data/services/session-service'
import { type NextRequest, NextResponse } from 'next/server'

export async function POST(_request: NextRequest) {
  const cookie = await getSessionFromCookies()
  invalidateCachedSession(cookie)
  await deleteCookieSession()

  return NextResponse.json({
    success: true,
    message: 'Logged out successfully',
  })
}
