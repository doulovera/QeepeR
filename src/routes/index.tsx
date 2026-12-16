import { createFileRoute } from '@tanstack/react-router'

import { Faq } from '@/components/landing/faq'
import { Features } from '@/components/landing/features'
import { Footer } from '@/components/landing/footer'
import { Hero } from '@/components/landing/hero'

export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  return (
    <>
      <main>
        <Hero />
        <Features />
        <Faq />
      </main>
      <Footer />
    </>
  )
}
