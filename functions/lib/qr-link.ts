import type { WranglerBindings } from '../types'
import type { QrResponse } from './db'

import * as db from './db'
import { getRandomString } from '../utils/get-random-string'

export const generateQrLink = async (c: { env: WranglerBindings }, url: string, defaultKey?: string) => {
  let key = defaultKey || undefined

  if (!key) key = getRandomString()
  // TODO: validate URL ALWAYS starts with `http://` or `https://`, it will throw an error otherwise
  const response = await db.set(c, key, url)

  if (!response) {
    throw new Error('Failed to create QR link')
  }

  return key
}

export const getQrLink = async (c: { env: WranglerBindings }, key: string): Promise<QrResponse | null> => {
  const qr = await db.get(c, key)

  if (!qr) {
    return null
  }

  return qr
}

export const deleteQrLink = async (c: { env: WranglerBindings }, key: string) => {
  const response = await db.del(c, key)

  if (!response) {
    throw new Error('Failed to delete QR link')
  }
}

export const updateQrLink = async (c: { env: WranglerBindings }, key: string, url: string) => {  
  const response = await db.set(c, key, url)

  if (!response) {
    throw new Error('Failed to update QR link')
  }

  return url
}

export async function getQrViews(
  c: { env: WranglerBindings },
  key: string,
  record = false,
): Promise<number | null> {
  const { enabled, legacyViews } = await db.viewSetting(c, key)
  if (!enabled) return null
  if (!c.env.VIEWS_URL) {
    if (!record) return legacyViews
    throw new Error('Missing VIEWS_URL')
  }

  const response = await fetch(c.env.VIEWS_URL, {
    method: 'POST',
    redirect: 'error',
    headers: {
      Authorization: `Bearer ${c.env.TOKEN_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ key, record, legacyViews }),
  })
  if (!response.ok) throw new Error(`View request failed (${response.status})`)
  const result: { views: number | null } = await response.json()
  return result.views
}
