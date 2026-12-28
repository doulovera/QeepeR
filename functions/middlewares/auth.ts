import type { MiddlewareHandler } from 'hono'
import type { HonoContext } from '../types'

export const authMiddleware: MiddlewareHandler<HonoContext> = async (
  c,
  next,
) => {
  const token = c.env.TOKEN_KEY
  if (!token || c.req.header('Authorization') !== `Bearer ${token}`) {
    return c.json({ error: 'Unauthorized' }, 401)
  }
  await next()
}
