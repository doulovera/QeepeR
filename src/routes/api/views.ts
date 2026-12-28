import { createFileRoute } from '@tanstack/react-router'

import { handleViewRequest } from '@/data/services/qr-views'

export const Route = createFileRoute('/api/views')({
  server: {
    handlers: { POST: ({ request }) => handleViewRequest(request) },
  },
})
