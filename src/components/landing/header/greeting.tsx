import { Smile } from '@/components/illustrations/smile'
import { useSession } from '@/components/shared/session-provider'
import { useTranslations } from '@/i18n/provider'

/** A sticker that drops in below the account menu right after signing in. */
export function Greeting({ name }: { name?: string }) {
  const t = useTranslations()
  const { hasJustSignedIn, endGreeting } = useSession()

  return (
    // Always mounted so screen readers announce it. It fits in the space above
    // the content of the page, and never gets in the way of a click.
    <output className="pointer-events-none absolute right-0 top-full z-10 mt-2 max-[780px]:mt-1.5">
      {hasJustSignedIn && name && (
        <span
          onAnimationEnd={(e) => {
            // The smile's own animation bubbles up to here too.
            if (e.target === e.currentTarget) endGreeting()
          }}
          className="flex origin-top-right -rotate-2 animate-greet items-center gap-2.5 whitespace-nowrap rounded-[50px] border-[3px] border-black bg-[#ff97d5] py-1.5 pl-2.5 pr-5 font-display text-[22px] font-extrabold leading-[1.2] tracking-[-0.04em] shadow-[4px_4px_0_#000] motion-reduce:animate-greet-still max-[780px]:gap-2 max-[780px]:border-2 max-[780px]:py-1 max-[780px]:pl-2 max-[780px]:pr-3.5 max-[780px]:text-[17px] max-[780px]:shadow-[3px_3px_0_#000]"
        >
          <Smile
            outline={5}
            className="size-[1.4em] shrink-0 animate-wiggle motion-reduce:animate-none"
          />
          <span className="max-w-[220px] truncate">
            {t('greeting').replace('{name}', () => name.split(' ')[0])}
          </span>
        </span>
      )}
    </output>
  )
}
