import { headers } from 'next/headers'
import { cache } from 'react'
import { getUserMe } from '@/data/services/get-user-me-service'
import { McpShowcase } from './showcase'

const FALLBACK_ORIGIN = 'https://qeeper.app'

const getRequestOrigin = cache(async () => {
  const requestHeaders = await headers()
  const host =
    requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host')
  if (!host) return FALLBACK_ORIGIN
  const isLocal =
    host.startsWith('localhost') || host.startsWith('127.0.0.1')
  const proto =
    requestHeaders.get('x-forwarded-proto') ?? (isLocal ? 'http' : 'https')
  return `${proto}://${host}`
})

export async function Mcp() {
  const [user, origin] = await Promise.all([getUserMe(), getRequestOrigin()])

  return <McpShowcase isUserLogged={!!user?.uid} origin={origin} />
}
