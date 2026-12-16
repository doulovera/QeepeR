import { createFileRoute } from '@tanstack/react-router'

import { type Defer, handleMcpRequest } from '@/data/mcp/handler'

type HostRequest = Request & {
  waitUntil?: (promise: Promise<unknown>) => void
}

function handle({ request }: { request: HostRequest }) {
  const defer: Defer = (task) => {
    const promise = task()
    request.waitUntil?.(promise)
  }
  return handleMcpRequest(request, defer)
}

export const Route = createFileRoute('/api/mcp')({
  server: {
    handlers: { GET: handle, POST: handle, DELETE: handle },
  },
})
