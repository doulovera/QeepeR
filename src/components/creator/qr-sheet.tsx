import { useTranslations } from '@/i18n/provider'
import { cn } from '@/lib'

type Props = {
  /** null while there is no code to show */
  svg: string | null
  label: string
  className?: string
}

/** The sheet a code is printed on. Its size never depends on the code. */
export function QrSheet({ svg, label, className }: Props) {
  const t = useTranslations()
  const sheet = cn('aspect-square border-black bg-white', className)

  if (svg) {
    return (
      <div
        role="img"
        aria-label={label}
        className={cn(
          sheet,
          '[&>svg]:block [&>svg]:size-full [&>svg]:rounded-[inherit]',
        )}
        // biome-ignore lint/security/noDangerouslySetInnerHtml: generated from the QR matrix, never from the raw text
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    )
  }

  return (
    <div
      className={cn(
        sheet,
        'relative grid place-items-center [container-type:inline-size]',
      )}
    >
      {/* Only the corners of a code, so it can't be mistaken for a real one. */}
      <svg
        viewBox="0 0 33 33"
        aria-hidden="true"
        className="absolute inset-0 size-full text-[#d3c5fb]"
      >
        <path
          d="M4.5 4.5h6v6h-6zM22.5 4.5h6v6h-6zM4.5 22.5h6v6h-6z"
          fill="none"
          stroke="currentColor"
        />
        <path d="M6 6h3v3H6zM24 6h3v3h-3zM6 24h3v3H6z" fill="currentColor" />
      </svg>
      <p className="relative w-[68%] text-center font-display text-[9.5cqw] font-extrabold leading-[1.08] tracking-[-0.04em]">
        {t('qrPending')}
      </p>
    </div>
  )
}
