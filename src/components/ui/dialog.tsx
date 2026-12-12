'use client'

import { type ReactNode, useId, useLayoutEffect, useRef } from 'react'

import { Close } from '@/components/icons/close'
import { useTranslations } from '@/i18n/provider'
import { cn } from '@/lib'

type DialogProps = {
  title: string
  children: ReactNode
  onClose: () => void
  /** Keeps the dialog open while an action is running */
  busy?: boolean
  wide?: boolean
}

/**
 * Modal shown for as long as it is mounted. The native element traps focus,
 * closes on Escape and gives focus back to the control that opened it.
 * Mark a field with `data-autofocus` to focus it instead of the close button.
 */
function Dialog({
  title,
  children,
  onClose,
  busy = false,
  wide = false,
}: DialogProps) {
  const t = useTranslations()
  const titleId = useId()
  const ref = useRef<HTMLDialogElement>(null)

  // Layout effect: its cleanup runs while the dialog is still in the document,
  // which is what lets close() restore focus.
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => busy && event.preventDefault()}
      // `close` fires late, so ignore it if the dialog was reopened meanwhile.
      onClose={() => !ref.current?.open && onClose()}
      className={cn(
        'm-auto rounded-[14px] border-[3px] border-black bg-white p-[26px] text-black shadow-[7px_7px_0_#000] [overflow-wrap:anywhere] backdrop:bg-[#130c2c66]',
        wide
          ? 'w-[min(780px,90%)] max-[700px]:p-[18px] max-[700px]:pt-[22px]'
          : 'w-[min(440px,90%)]',
      )}
    >
      <div className="mb-[22px] flex items-center justify-between gap-2.5">
        <h2 id={titleId} className="text-[28px] leading-tight">
          {title}
        </h2>
        <button
          type="button"
          aria-label={t('close')}
          disabled={busy}
          onClick={onClose}
          className="rounded-[5px] p-[5px] hover:bg-sun/50 disabled:opacity-40"
        >
          <Close className="size-5" />
        </button>
      </div>
      {children}
    </dialog>
  )
}

export { Dialog }
