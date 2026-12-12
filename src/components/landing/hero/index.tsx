'use client'

import { useMemo, useRef, useState } from 'react'

import { ChevronDown } from '@/components/icons/chevron-down'
import { Close } from '@/components/icons/close'
import { Download } from '@/components/icons/download'
import { Link } from '@/components/icons/link'
import { Button } from '@/components/ui/button'
import { useTranslations } from '@/i18n/provider'
import { downloadPng, downloadSvg } from '@/utils/download-image'
import { generateQrSvg } from '@/utils/generate-qr'
import { QrArt } from './qr-art'

// Encoded until the visitor types something, so the sample is scannable too.
const SAMPLE = 'https://qr.doulo.dev'

const FORMATS = { PNG: downloadPng, SVG: downloadSvg } as const
type Format = keyof typeof FORMATS

export function Hero() {
  const t = useTranslations()
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [format, setFormat] = useState<Format>('PNG')
  const [showRequired, setShowRequired] = useState(false)

  const content = text.trim()
  // null means the content does not fit in a QR code.
  const svg = useMemo(() => {
    try {
      return generateQrSvg(content || SAMPLE)
    } catch {
      return null
    }
  }, [content])

  const error = !svg
    ? t('contentTooLong')
    : showRequired && !content
      ? t('contentRequired')
      : null

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!content || !svg) {
      setShowRequired(true)
      inputRef.current?.focus()
      return
    }
    FORMATS[format]('qeeper', svg)
  }

  const handleClear = () => {
    setText('')
    setShowRequired(false)
    inputRef.current?.focus()
  }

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
          <p className="mb-7 mt-[38px] text-[clamp(18px,1.56vw,21px)] font-semibold leading-[1.4] tracking-[-0.022em] max-[780px]:mb-[21px] max-[780px]:mt-[27px] max-[780px]:text-[17px]">
            {t('heroLead')}
            <br />
            {t('heroNote')}
          </p>

          <form noValidate onSubmit={handleSubmit} className="max-w-[510px]">
            <div className="relative">
              <label className="flex h-[62px] items-center gap-3.5 rounded-[10px] border-[3px] border-black bg-white pl-[19px] text-[19px] outline-offset-4 outline-ring focus-within:outline focus-within:outline-[3px] max-[780px]:h-[54px] max-[780px]:gap-2.5 max-[780px]:pl-3.5 max-[780px]:text-[17px]">
                <Link className="size-[1.2em] shrink-0" />
                <span className="sr-only">{t('content')}</span>
                <input
                  ref={inputRef}
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder={t('contentPlaceholder')}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-required="true"
                  aria-invalid={!!error}
                  aria-describedby="content-error"
                  className={`h-full min-w-0 flex-1 text-ellipsis rounded-r-[7px] bg-transparent placeholder:text-[#65656e] focus:outline-none ${text ? 'pr-[49px]' : 'pr-3'}`}
                />
              </label>
              {text && (
                <button
                  type="button"
                  aria-label={t('clearInput')}
                  onClick={handleClear}
                  className="absolute right-2.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-md hover:bg-tint"
                >
                  <Close className="size-5" />
                </button>
              )}
            </div>
            <p
              id="content-error"
              role="alert"
              className="text-[15px] font-bold text-[#930025] [&:not(:empty)]:pt-1.5"
            >
              {error}
            </p>

            <div className="mt-[17px] flex items-center gap-3.5 max-[780px]:mt-3.5 max-[780px]:gap-2.5">
              <Button
                type="submit"
                variant="cta"
                size="lg"
                className="min-w-0 flex-1"
              >
                <Download />
                {t('downloadQr')}
              </Button>
              <div className="relative h-[62px] rounded-[10px] border-[3px] border-black bg-white text-[19px] shadow-[5px_5px_0_#000] max-[1020px]:text-lg max-[780px]:h-[54px] max-[780px]:text-[17px] max-[370px]:text-[15px]">
                <select
                  aria-label={t('downloadFormat')}
                  value={format}
                  onChange={(event) => setFormat(event.target.value as Format)}
                  className="h-full cursor-pointer appearance-none rounded-[7px] bg-transparent pl-[18px] pr-[42px] font-extrabold max-[1020px]:pl-[13px] max-[1020px]:pr-9 max-[370px]:pl-[9px] max-[370px]:pr-[29px]"
                >
                  {Object.keys(FORMATS).map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-[18px] -translate-y-1/2 max-[1020px]:right-2.5 max-[370px]:right-1.5" />
              </div>
            </div>
          </form>
        </div>

        <QrArt svg={svg} isSample={!content} />
      </div>
    </section>
  )
}
