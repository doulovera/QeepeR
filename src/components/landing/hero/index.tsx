'use client'

import { useEffect } from 'react'

import { CreatorForm } from '@/components/creator/creator-form'
import { useCreator } from '@/components/creator/use-creator'
import { useSession } from '@/components/shared/session-provider'
import { useTranslations } from '@/i18n/provider'
import { cn } from '@/lib'
import { generateQrSvg } from '@/utils/generate-qr'
import { QrArt } from './qr-art'

// Shown until the visitor types something. It can be scanned too.
const SAMPLE = generateQrSvg('https://qr.doulo.dev')

export function Hero() {
  const t = useTranslations()
  const { hasDraftRef } = useSession()
  const creator = useCreator({ initialMode: 'static' })
  const isDynamic = creator.mode === 'dynamic'
  const isSample = !isDynamic && !creator.text.trim()

  // The login button in the header is not part of this form.
  useEffect(() => {
    hasDraftRef.current = isDynamic || !!creator.text
    return () => {
      hasDraftRef.current = false
    }
  }, [hasDraftRef, isDynamic, creator.text])

  return (
    <section
      id="generator"
      className="dotted overflow-x-clip border-b-[3px] border-black"
    >
      <div className="wrap grid grid-cols-[1fr_0.93fr] items-center gap-[7%] pb-[clamp(80px,7vw,105px)] pt-[clamp(65px,6vw,100px)] max-[1020px]:grid-cols-[1.1fr_1fr] max-[1020px]:gap-[4%] max-[780px]:max-w-[510px] max-[780px]:grid-cols-1 max-[780px]:gap-[69px] max-[780px]:pb-[76px] max-[780px]:pt-[45px]">
        <div className="min-w-0">
          <h1 className="whitespace-nowrap text-[clamp(60px,6.95vw,92px)] leading-[0.91] tracking-[-0.054em] max-[1020px]:text-[7.3vw] max-[780px]:text-[min(14vw,78px)]">
            {t('heroTitle')}
            <br />
            <span className="relative">
              {t('heroTitleEnd')}
              <svg
                viewBox="0 0 400 30"
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[-9%] left-[1%] w-full text-accent"
              >
                <path
                  d="M4 20Q162 -4 395 12Q215 10 67 26"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="7"
                />
              </svg>
            </span>
          </h1>
          {/* Both are laid out, so changing the type never moves the form. */}
          <div className="mb-7 mt-[38px] grid text-[clamp(18px,1.56vw,21px)] font-semibold leading-[1.4] tracking-[-0.022em] max-[780px]:mb-[21px] max-[780px]:mt-[27px] max-[780px]:text-[17px] [&>p]:[grid-area:1/1]">
            <p className={cn(isDynamic && 'invisible')}>
              {t('heroLead')}
              <br />
              {t('heroNote')}
            </p>
            <p className={cn(!isDynamic && 'invisible')}>
              {t('heroDynamicLead')}
              <br />
              {t(creator.isSignedIn ? 'heroDynamicSaved' : 'heroDynamicNote')}
            </p>
          </div>

          {/* The margin takes back the space reserved for messages. */}
          <CreatorForm
            creator={creator}
            className="max-w-[510px] min-[781px]:-mb-[57px]"
          />
        </div>

        <QrArt
          svg={isSample ? SAMPLE : creator.svg}
          label={t(
            isSample
              ? 'sampleQr'
              : creator.shortUrl
                ? 'shortLinkQr'
                : 'contentQr',
          )}
          sticker={t(isDynamic && !creator.shortUrl ? 'editMe' : 'scanMe')}
        />
      </div>
    </section>
  )
}
