import type { KVNamespace } from '@cloudflare/workers-types'
import type { Context } from 'hono'

export type HonoContext = {
  Bindings: {
    KV: KVNamespace
    TOKEN_KEY: string
    VIEWS_URL?: string
  }
}

export type QeeperCtx = Context<HonoContext>
