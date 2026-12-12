import { Smile } from '@/components/illustrations/smile'
import { useTranslations } from '@/i18n/provider'
import { cn } from '@/lib'

type Props = {
  /** null when the content is too long to encode */
  svg: string | null
  isSample: boolean
}

// Once it shows the visitor's own code, the sheet straightens up and the
// stickers move out of the way so the code can be scanned from the screen.
export function QrArt({ svg, isSample }: Props) {
  const t = useTranslations()
  const sheet =
    'rounded-[20px] border-4 border-black shadow-[8px_8px_0_#000] max-[780px]:rounded-[14px] max-[780px]:border-[3px] max-[780px]:shadow-[5px_5px_0_#000]'

  return (
    <div className="grid place-items-center">
      <div className="relative isolate w-[74%] max-[780px]:w-[63%]">
        <div
          className={cn(
            'absolute inset-[-3%_-3%_2%_1%] -z-10 rotate-[10deg] bg-[#9975ff]',
            sheet,
          )}
        />
        <div
          role="img"
          aria-label={t(isSample ? 'sampleQr' : 'contentQr')}
          className={cn(
            'aspect-square bg-white [&>svg]:block [&>svg]:size-full [&>svg]:rounded-2xl max-[780px]:[&>svg]:rounded-[11px]',
            sheet,
            isSample && '-rotate-[5deg]',
          )}
          // biome-ignore lint/security/noDangerouslySetInnerHtml: generated from the QR matrix, never from the raw text
          dangerouslySetInnerHTML={{ __html: svg ?? '' }}
        />
        <Smile
          className={cn(
            'absolute right-[-22%] rotate-[14deg] [filter:drop-shadow(3px_4px_black)]',
            isSample ? 'top-[-18%] w-[40%]' : 'top-[-21%] w-[32%]',
          )}
        />
        <svg
          viewBox="0 0 150 100"
          aria-hidden="true"
          className="absolute left-[-51%] top-[29%] w-[45%] rotate-[17deg] max-[1020px]:left-[-33%] max-[1020px]:w-[27%] max-[780px]:hidden"
        >
          <path
            d="M5 80C58 88 82 29 60 23C37 17 51 99 139 28M110 30l31-6-8 28"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span
          className={cn(
            'absolute left-[-14%] whitespace-nowrap rounded-[50px] border-[3px] border-black bg-[#ff97d5] px-[25px] py-3 font-display text-[clamp(23px,2.25vw,32px)] font-extrabold leading-[1.05] tracking-[-0.05em] shadow-[4px_4px_0_#000] max-[1020px]:px-[17px] max-[1020px]:py-[9px] max-[780px]:left-[-16%] max-[780px]:px-[15px] max-[780px]:py-2 max-[780px]:text-xl',
            isSample
              ? 'bottom-[-12%] -rotate-12 max-[1020px]:bottom-[-15%]'
              : 'bottom-[-6%] translate-y-[52%] -rotate-[8deg] max-[780px]:bottom-[-10%]',
          )}
        >
          {t('scanMe')}
        </span>
        <svg
          viewBox="0 0 60 60"
          aria-hidden="true"
          className="absolute left-[-19%] top-[-11%] w-[17%]"
        >
          <path
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
            d="m49 6-1 24M11 11l19 22M5 48l17 2"
          />
        </svg>
      </div>
    </div>
  )
}
