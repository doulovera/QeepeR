import type { HonoContext } from './types'

import { Hono } from 'hono'
import { cors } from 'hono/cors'

import codeGenRoutes from './controllers/code.controller'

import { authMiddleware } from './middlewares/auth'

import { getQrLink, getQrViews } from './lib/qr-link'

import * as ROUTES from './constants/routes'

const app = new Hono<HonoContext>()

app.use('*', cors())
app.use(`${ROUTES.GENERATION}/*`, authMiddleware)

app.route(ROUTES.GENERATION, codeGenRoutes())

app.get('/', (c) => {
  const LANDING_PAGE = 'https://qr.doulo.dev'
  return c.redirect(LANDING_PAGE)
})

app.get('/:key', async (c) => {
  const key = c.req.param('key')
  if (!key || key.startsWith('views:'))
    return c.json({ error: 'Not found' }, 404)

  const qr = await getQrLink(c, key)
  if (!qr) return c.json({ error: 'Not found' }, 404)
  const redirect = c.redirect(qr)
  // Hono also routes HEAD through GET. Only count actual GET redirects.
  if (c.req.method === 'GET') {
    c.executionCtx.waitUntil(
      getQrViews(c, key, true).catch((error) =>
        console.error('View failed', error),
      ),
    )
  }
  return redirect
})

export default app
