import { QrSheet } from '@/components/creator/qr-sheet'
import { Smile } from '@/components/illustrations/smile'
import { cn } from '@/lib'

type Props = {
  /** null while there is no code to show */
  svg: string | null
  label: string
  sticker: string
}

// Nothing here moves with the content. The stickers only touch the edge of the
// sheet, so even the densest code can always be scanned from the screen.
export function QrArt({ svg, label, sticker }: Props) {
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
        <QrSheet
          svg={svg}
          label={label}
          className={cn(sheet, '-rotate-[5deg]')}
        />
        <Smile className="absolute right-[-29%] top-[-30%] w-[36%] rotate-[14deg] [filter:drop-shadow(3px_4px_black)]" />
        <svg
          viewBox="0 0 150 100"
          aria-hidden="true"
          className="absolute left-[-41%] top-[20%] w-[35%] rotate-[17deg] max-[1020px]:left-[-32%] max-[1020px]:top-[11%] max-[1020px]:w-[26%] max-[780px]:hidden"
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
        <span className="absolute bottom-[-11%] left-[-14%] max-[1020px]:bottom-[-13%] translate-y-1/2 -rotate-[10deg] whitespace-nowrap rounded-[50px] border-[3px] border-black bg-[#ff97d5] px-[25px] py-3 font-display text-[clamp(23px,2.25vw,32px)] font-extrabold leading-[1.05] tracking-[-0.05em] shadow-[4px_4px_0_#000] max-[1020px]:px-[17px] max-[1020px]:py-[9px] max-[780px]:left-[-16%] max-[780px]:px-[15px] max-[780px]:py-2 max-[780px]:text-xl">
          {sticker}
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
