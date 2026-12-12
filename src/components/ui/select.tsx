'use client'

import type { ComponentProps } from 'react'

type SelectProps = Omit<
  ComponentProps<'select'>,
  'onPointerDown' | 'onKeyDown' | 'onBlur'
>

/**
 * A native select for use inside a `field-box`. Browsers match `:focus-visible`
 * on a select even when it was clicked, so its ring would stay after picking an
 * option with the mouse. This marks pointer use until the keyboard takes over.
 */
function Select(props: SelectProps) {
  return (
    <select
      {...props}
      onPointerDown={(event) => {
        event.currentTarget.dataset.pointer = ''
      }}
      onKeyDown={(event) => {
        delete event.currentTarget.dataset.pointer
      }}
      onBlur={(event) => {
        delete event.currentTarget.dataset.pointer
      }}
    />
  )
}

export { Select }
