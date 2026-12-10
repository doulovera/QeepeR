import { type NextRequest, NextResponse } from 'next/server'
import { LOCALE_COOKIE, resolveLocale } from '@/i18n/messages'

const SESSION_COOKIE = '__session'

export function proxy(request: NextRequest) {
  // Authenticated sessions render dynamically to display account state on SSR.
  if (request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.next()
  }

  // Only rewrite document/RSC reads; keep Server Action POSTs on the dynamic route.
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return NextResponse.next()
  }

  const acceptLanguage = request.headers
    .get('accept-language')
    ?.split(',')[0]
    ?.split(';')[0]
    ?.trim()
  const locale = resolveLocale(
    request.cookies.get(LOCALE_COOKIE)?.value,
    acceptLanguage,
  )

  const url = request.nextUrl.clone()
  url.pathname = `/landing/${locale}`
  return NextResponse.rewrite(url)
}

export const config = {
  matcher: ['/'],
}
