import Link from 'next/link'

import { Smile } from '@/components/illustrations/smile'
import { Button } from '@/components/ui/button'
import { Text } from '@/i18n/provider'

export default function NotFound() {
  return (
    <main className="dotted grid flex-1 place-items-center">
      <div className="wrap flex flex-col items-center py-16 text-center">
        <Smile className="w-[132px] rotate-[167deg] [filter:drop-shadow(-3px_-4px_black)] max-[700px]:w-[104px]" />
        <h1 className="mt-9 text-[clamp(38px,5.45vw,76px)] leading-[0.98] tracking-[-0.058em]">
          <Text id="notFoundTitle" />
        </h1>
        <p className="mb-8 mt-5 text-[19px] font-semibold leading-[1.4] tracking-[-0.022em] max-[700px]:text-[17px]">
          <Text id="notFoundBody" />
        </p>
        <Button
          asChild
          variant="cta"
          size="xl"
          className="hover:bg-[#ffed7c]"
        >
          <Link href="/">
            <Text id="backToGenerator" />
          </Link>
        </Button>
      </div>
    </main>
  )
}
