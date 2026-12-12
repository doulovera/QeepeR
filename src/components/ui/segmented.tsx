import type { ReactNode } from 'react'

import { cn } from '@/lib'

type Props<T extends string> = {
  /** Names the group for screen readers */
  legend: string
  options: {
    value: T
    content: ReactNode
    /** Needed when the content has no text */
    label?: string
  }[]
  value: T
  onChange: (value: T) => void
  disabled?: boolean
  /** Follows the smaller borders and corners of the toolbar on phones */
  compact?: boolean
  className?: string
  boxClassName?: string
  segmentClassName?: string
}

/** Joined buttons that pick one of a few options. */
export function Segmented<T extends string>({
  legend,
  options,
  value,
  onChange,
  disabled,
  compact = false,
  className,
  boxClassName,
  segmentClassName,
}: Props<T>) {
  return (
    <fieldset className={className}>
      <legend className="sr-only">{legend}</legend>
      {/* Not on the fieldset itself: Chrome leaves a light seam between the
          box and the hard shadow of a fieldset. */}
      <div
        className={cn(
          'joined rounded-[10px] p-[3px] font-extrabold tracking-[-0.015em]',
          compact && 'max-[700px]:rounded-base max-[700px]:p-0.5',
          boxClassName,
        )}
      >
        {options.map(({ value: option, content, label }) => (
          <button
            key={option}
            type="button"
            aria-label={label}
            title={label}
            aria-pressed={option === value}
            disabled={disabled}
            onClick={() => onChange(option)}
            className={cn(
              'focus-inset grid h-full place-items-center first-of-type:rounded-l-[7px] last-of-type:rounded-r-[7px]',
              compact &&
                'max-[700px]:first-of-type:rounded-l-md max-[700px]:last-of-type:rounded-r-md',
              option === value ? 'bg-main' : 'bg-white enabled:hover:bg-[#ffec9d]',
              segmentClassName,
            )}
          >
            {content}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
