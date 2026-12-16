import '@tanstack/react-start/server-only'

import { getCookie, getRequestHeader } from '@tanstack/react-start/server'

import { LOCALE_COOKIE, resolveLocale } from './messages'

export function getRequestLocale() {
  const language = getRequestHeader('accept-language')
    ?.split(',')[0]
    ?.split(';')[0]
    ?.trim()
  return resolveLocale(getCookie(LOCALE_COOKIE), language)
}
