import { Hono } from 'hono'
import { aliasPattern, destination } from '../../src/utils/short-link'
import {
  callbackUrl,
  legacyViews,
  readRedirect,
  requestViews,
} from '../lib/qr-link'
import type { HonoContext } from '../types'

const code = new Hono<HonoContext>()

code.use('/:key/*', async (c, next) => {
  if (!aliasPattern.test(c.req.param('key')))
    return c.json({ error: 'Invalid alias' }, 400)
  await next()
})

// The app publishes the complete Firestore configuration. Never merge with a
// potentially stale KV value, even when only changing the tracking switch.
code.put('/:key/config', async (c) => {
  const key = c.req.param('key')
  const body = await c.req.json().catch(() => null)
  const url = destination(
    body?.destinationUrl,
    new URL(`/${key}`, c.req.url).href,
  )
  if (
    !url ||
    typeof body?.viewsEnabled !== 'boolean' ||
    typeof body.version !== 'string' ||
    !aliasPattern.test(body.version)
  ) {
    return c.json({ error: 'Invalid configuration' }, 400)
  }
  if (body.viewsEnabled && !callbackUrl(c)) {
    return c.json({ error: 'Views are unavailable' }, 503)
  }
  await c.env.KV.put(key, url, {
    metadata: { viewsEnabled: body.viewsEnabled, version: body.version },
  })
  return c.json({ success: true })
})

code.delete('/:key', async (c) => {
  const key = c.req.param('key')
  if (!aliasPattern.test(key)) return c.json({ error: 'Invalid alias' }, 400)
  // A cached miss is not proof the redirect has already been removed.
  await c.env.KV.delete(key)
  return c.json({ success: true })
})

code.get('/:key/legacy', async (c) => {
  const key = c.req.param('key')
  return c.json({ views: await legacyViews(c, key) })
})

code.get('/:key/info', async (c) => {
  const key = c.req.param('key')
  const link = await readRedirect(c, key)
  if (!link) return c.json({ error: 'Not found' }, 404)
  let views: number | null
  try {
    views = await requestViews(c, key, link.metadata, false)
  } catch {
    return c.json({ error: 'Views are unavailable' }, 503)
  }
  return c.json({
    success: true,
    response: {
      destinationUrl: link.url,
      views,
      viewsDisabled: views === null,
    },
  })
})

export default code
