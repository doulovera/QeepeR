import { Hero } from '@/components/landing/hero'
import { Mcp } from '@/components/landing/mcp'
import { LandingShell } from '@/components/landing/shell'

export default async function Home() {
  return (
    <LandingShell>
      <Hero />
      <Mcp />
      {/* <Bento /> */}
      {/* <UseCases /> */}
      {/* <Footer /> */}
    </LandingShell>
  )
}
