import type { Context } from "hono";

export async function authMiddleware(c: Context, next: () => void) {
  const token = c.req.header('Authorization')
  if (!token) return c.json({ error: 'Unauthorized' }, 401)

  const raw = token.startsWith('Bearer ') ? token.slice(7) : token
  if (raw !== c.env.TOKEN_KEY) {
    return c.json({ error: 'Unauthorized' }, 401)
  }

  return next()
}