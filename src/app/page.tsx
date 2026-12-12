import { Faq } from '@/components/landing/faq'
import { Features } from '@/components/landing/features'
import { Footer } from '@/components/landing/footer'
import { Hero } from '@/components/landing/hero'

export default function Home() {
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
