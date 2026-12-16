import type { HonoContext, QeeperCtx } from '../types'

import { Hono } from 'hono'

import { successPayload, errorPayload } from '../lib/response'
import { setViewSetting } from '../lib/db'
import ApplicationError from '../lib/error'
import {
  deleteQrLink,
  generateQrLink,
  getQrLink,
  getQrViews,
  updateQrLink,
} from '../lib/qr-link'

import { API_RESPONSE } from '../constants/errors'
import { extractAppUrl } from '../utils/extract-app-url'

export default function genRoutes() {
  const code = new Hono<HonoContext>()

  code.get('/:key/info', getInfoDynamicQR)
  code.post('/create', createDynamicQR)
  code.put('/:key/url', updateUrlDynamicQR)
  code.delete('/:key', deleteDynamicQR)

  // Paused links have no destination in KV, but can still be configured.
  code.put('/:key/views', async (c) => {
    const key = c.req.param('key')
    const body = await c.req.json().catch(() => null)
    if (
      !/^[A-Za-z0-9_-]{1,128}$/.test(key) ||
      typeof body?.enabled !== 'boolean'
    ) {
      return c.json({ error: 'Invalid view setting' }, 400)
    }
    const { enabled, legacyViews } = body
    if (
      legacyViews != null &&
      (!Number.isSafeInteger(legacyViews) || legacyViews < 0)
    ) {
      return c.json({ error: 'Invalid view count' }, 400)
    }
    if (enabled && !c.env.VIEWS_URL) {
      return c.json({ error: 'Views are unavailable' }, 503)
    }
    const previous = await setViewSetting(c, key, enabled, legacyViews)
    return successPayload(c, { success: true, previous })
  })

  return code
}

/**
 * This is the controller for generating a dynamic QR code. It handles incoming requests by parsing the request body,
 * validating the presence of a URL, generating a QR code for the URL, and returning a success payload with the QR code.
 * If any errors occur during this process, it returns an error payload.
 * @param c The Hono context
 */
export const createDynamicQR = async (c: QeeperCtx) => {
  try {
    const body = await c.req.json()
    if (!body)
      throw new ApplicationError(
        API_RESPONSE.MISSING_BODY.TITLE,
        API_RESPONSE.MISSING_BODY.MESSAGE,
        400,
      )

    const { url, key: overridedKey } = body
    if (!url)
      throw new ApplicationError(
        API_RESPONSE.MISSING_BODY_KEY.TITLE,
        API_RESPONSE.MISSING_BODY_KEY.MESSAGE('url'),
        400,
      )

    const key = await generateQrLink(c, url, overridedKey)
    const appUrl = extractAppUrl(c.req.url)
    const qrUrl = `${appUrl}/${key}`

    return successPayload(c, { success: true, key, url: qrUrl })
  } catch (error) {
    return errorPayload(c, error as Error)
  }
}

/**
 * This is the controller for getting the information of a QR code. It handles incoming requests by parsing the request parameters,
 * validating the presence of a key, and fetching the information of the QR code. It returns a success payload with the information
 * of the QR code. If any errors occur during this process, it returns an error payload.
 * @param c The Hono context
 */
export const getInfoDynamicQR = async (c: QeeperCtx) => {
  try {
    const key = c.req.param('key')
    if (!key)
      throw new ApplicationError(
        API_RESPONSE.MISSING_BODY_KEY.TITLE,
        API_RESPONSE.MISSING_BODY_KEY.MESSAGE('key'),
        400,
      )

    const destinationUrl = await getQrLink(c, key)
    const views = await getQrViews(c, key)
    const isViewsDisabled = views === null

    const response = {
      destinationUrl,
      views,
      viewsDisabled: isViewsDisabled,
    }

    return successPayload(c, { success: true, response })
  } catch (error) {
    return errorPayload(c, error as Error)
  }
}

export const updateUrlDynamicQR = async (c: QeeperCtx) => {
  try {
    const body = await c.req.json()
    if (!body)
      throw new ApplicationError(
        API_RESPONSE.MISSING_BODY.TITLE,
        API_RESPONSE.MISSING_BODY.MESSAGE,
        400,
      )

    const key = c.req.param('key')
    if (!key)
      throw new ApplicationError(
        API_RESPONSE.MISSING_BODY_KEY.TITLE,
        API_RESPONSE.MISSING_BODY_KEY.MESSAGE('key'),
        400,
      )

    const qr = await getQrLink(c, key)
    if (!qr)
      throw new ApplicationError(
        API_RESPONSE.NOT_FOUND.TITLE,
        API_RESPONSE.NOT_FOUND.MESSAGE,
        404,
      )

    const { url: newUrl } = body
    const response = await updateQrLink(c, key, newUrl)

    return successPayload(c, { success: true, url: response })
  } catch (error) {
    return errorPayload(c, error as Error)
  }
}

export const deleteDynamicQR = async (c: QeeperCtx) => {
  try {
    const key = c.req.param('key')
    if (!key)
      throw new ApplicationError(
        API_RESPONSE.MISSING_BODY_KEY.TITLE,
        API_RESPONSE.MISSING_BODY_KEY.MESSAGE('key'),
        400,
      )

    const qr = await getQrLink(c, key)
    if (!qr)
      throw new ApplicationError(
        API_RESPONSE.NOT_FOUND.TITLE,
        API_RESPONSE.NOT_FOUND.MESSAGE,
        404,
      )

    const response = await deleteQrLink(c, key)

    return successPayload(c, { success: true, response })
  } catch (error) {
    return errorPayload(c, error as Error)
  }
}
