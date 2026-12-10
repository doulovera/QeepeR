import { API_RESPONSE } from "../constants/errors"
import ApplicationError from "../lib/error"

const ORIGIN_RE = /^(?:https?:\/\/)?(?:[^@/\n]+@)?(?:www\.)?([^:/?\n]+)/i

export const extractAppUrl = (url: string) => {
  if (url.includes('localhost')) return 'https://qr-generator.doulovera.workers.dev'

  const appUrl = url.match(ORIGIN_RE)?.[0]
  if (!appUrl) throw new ApplicationError(API_RESPONSE.INTERNAL_SERVER_ERROR.TITLE, API_RESPONSE.INTERNAL_SERVER_ERROR.MESSAGE, 500)
  return appUrl
}