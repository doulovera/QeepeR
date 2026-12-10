import { HeroView } from '@/components/landing/hero'
import { McpShowcase } from '@/components/landing/mcp/showcase'
import { LandingShell } from '@/components/landing/shell'

export const dynamic = 'force-static'
export const dynamicParams = false

const FALLBACK_ORIGIN = 'https://qeeper.app'

export default function StaticLandingPage() {
  return (
    <LandingShell>
      <HeroView isUserLogged={false} />
      <McpShowcase isUserLogged={false} origin={FALLBACK_ORIGIN} />
    </LandingShell>
  )
}
