import { useTranslations } from '@/i18n/provider'
import { cn } from '@/lib'

// Beyond this many slots the segments would not fit next to the text.
const MAX_SEGMENTS = 10

type Props = {
  active: number
  // null means unlimited
  limit: number | null
}

export function Usage({ active, limit }: Props) {
  const t = useTranslations()
  const text = t(limit === null ? 'activeUsageUnlimited' : 'activeUsage')
    .replace('{count}', String(active))
    .replace('{limit}', String(limit))

  return (
    <div className="flex items-center gap-[13px] font-bold tracking-[-0.02em] max-[700px]:flex-col max-[700px]:items-start max-[700px]:gap-1.5 max-[700px]:text-sm">
      {limit !== null &&
        (limit <= MAX_SEGMENTS ? (
          <span className="flex gap-1" aria-hidden="true">
            {Array.from({ length: limit }, (_, i) => i + 1).map((slot) => (
              <span
                key={slot}
                className={cn(
                  'h-3.5 w-[23px] rounded-[3px] border-2 border-black max-[700px]:h-[11px] max-[700px]:w-[19px]',
                  slot <= active ? 'bg-[#946aff]' : 'bg-white',
                )}
              />
            ))}
          </span>
        ) : (
          <span
            aria-hidden="true"
            className="h-3.5 w-[131px] overflow-hidden rounded-[3px] border-2 border-black bg-white max-[700px]:h-[11px]"
          >
            <span
              className="block h-full bg-[#946aff]"
              style={{ width: `${Math.min(100, (active / limit) * 100)}%` }}
            />
          </span>
        ))}
      {text}
    </div>
  )
}
