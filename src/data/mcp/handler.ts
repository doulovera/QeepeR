import '@tanstack/react-start/server-only'

import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'

import { resolveApiKey } from '@/data/services/api-key-service'
import { createMcpServer } from './server'

export type Defer = (task: () => Promise<void>) => void

const NO_STORE = { 'Cache-Control': 'no-store' }

const bearerToken = (request: Request) =>
  request.headers.get('authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1]

const isForeignOrigin = (request: Request) => {
  const origin = request.headers.get('origin')
  return !!origin && origin !== new URL(request.url).origin
}

export async function handleMcpRequest(request: Request, defer: Defer) {
  const key = bearerToken(request)
  let identity: Awaited<ReturnType<typeof resolveApiKey>>
  try {
    identity = key ? await resolveApiKey(key) : null
  } catch {
    return Response.json(
      { error: 'Authentication service unavailable' },
      { status: 503, headers: NO_STORE },
    )
  }

  if (!identity) {
    return Response.json(
      { error: 'Missing or invalid API key' },
      {
        status: 401,
        headers: {
          ...NO_STORE,
          'WWW-Authenticate': 'Bearer realm="qeeper", error="invalid_token"',
        },
      },
    )
  }

  if (isForeignOrigin(request)) {
    return Response.json({ error: 'Origin not allowed' }, { status: 403 })
  }

  defer(identity.touchLastUsed)

  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { Allow: 'POST' } })
  }

  const server = createMcpServer(identity.uid)
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  })

  try {
    await server.connect(transport)
    const response = await transport.handleRequest(request)
    response.headers.set('Cache-Control', 'no-store')
    return response
  } finally {
    await server.close()
  }
}
