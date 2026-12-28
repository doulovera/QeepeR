import { Hono } from 'hono'
import codeRoutes from './controllers/code.controller'
import { readRedirect, requestViews, shouldCount } from './lib/qr-link'
import { authMiddleware } from './middlewares/auth'
import type { HonoContext } from './types'

const app = new Hono<HonoContext>()

app.use('*', async (c, next) => {
  c.header('Cache-Control', 'no-store')
  // Hono decodes route parameters lazily and throws on malformed escapes.
  if (c.req.path.includes('%')) {
    try {
      decodeURIComponent(c.req.path)
    } catch {
      return c.text('Link unavailable', 404)
    }
  }
  await next()
})
app.use('/code/*', authMiddleware)
app.route('/code', codeRoutes)

app.get('/', (c) => c.redirect('https://qr.doulo.dev'))

app.get('/:key', async (c) => {
  const key = c.req.param('key')
  const link = await readRedirect(c, key)
  if (!link) return c.text('Link unavailable', 404)
  const redirect = c.redirect(link.url, 302)
  if (link.metadata?.viewsEnabled !== false && shouldCount(c)) {
    c.executionCtx.waitUntil(
      requestViews(c, key, link.metadata, true).catch((error) =>
        console.error('View failed', error),
      ),
    )
  }
  return redirect
})

export default app
