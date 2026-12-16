import { Link as RouterLink, useLocation } from '@tanstack/react-router'
import { useId } from 'react'

import { ChevronDown } from '@/components/icons/chevron-down'
import { Close } from '@/components/icons/close'
import { Copy } from '@/components/icons/copy'
import { Download } from '@/components/icons/download'
import { Google } from '@/components/icons/google'
import { Link } from '@/components/icons/link'
import { Plus } from '@/components/icons/plus'
import { LoadingDots } from '@/components/shared/loading-dots'
import { Button } from '@/components/ui/button'
import { Segmented } from '@/components/ui/segmented'
import { Select } from '@/components/ui/select'
import type { MessageKey } from '@/i18n/messages'
import { useTranslations } from '@/i18n/provider'
import { cn } from '@/lib'
import { type Creator, FORMATS, type Format, type Mode } from './use-creator'

const MODES: { value: Mode; label: MessageKey; hint: MessageKey }[] = [
  { value: 'static', label: 'static', hint: 'staticHint' },
  { value: 'dynamic', label: 'dynamic', hint: 'dynamicHint' },
]

const STEPS = {
  download: { icon: Download, label: 'downloadQr', variant: 'cta' },
  signIn: { icon: Google, label: 'continueWithGoogle', variant: 'neutral' },
  create: { icon: Plus, label: 'createQr', variant: 'cta' },
} as const

const fieldButton =
  'absolute right-2.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-md hover:bg-tint'

type Props = {
  creator: Creator
  /** Explains the types below the buttons, and uses shorter labels */
  isDialog?: boolean
  className?: string
}

/**
 * The creator's controls. The rows keep their place and size in every state,
 * and messages go in the space reserved below them, so nothing jumps.
 */
export function CreatorForm({ creator, isDialog = false, className }: Props) {
  const t = useTranslations()
  const pathname = useLocation({ select: (location) => location.pathname })
  const id = useId()
  const { inputRef, isCreating, mode, notice, shortUrl, step, text } = creator
  const { icon: StepIcon, label, variant } = STEPS[step]
  const isPending = step === 'signIn' ? creator.isSigningIn : isCreating
  const message =
    notice && t(notice.message).replace('{limit}', String(notice.limit))

  // Gives way to anything more pressing.
  const help: MessageKey | null =
    notice || shortUrl
      ? null
      : step === 'signIn'
        ? 'signInHelp'
        : isDialog
          ? mode === 'static'
            ? 'staticHelp'
            : 'createHelp'
          : null

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    creator.submit()
  }

  const handleCopy = async () => {
    if (!shortUrl) return
    try {
      await navigator.clipboard.writeText(shortUrl)
      creator.notify('linkCopied')
    } catch {
      // Left selected, ready to copy by hand.
      inputRef.current?.select()
      creator.notify('copyManually')
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className={className}>
      <Segmented
        legend={t('qrType')}
        options={MODES.map(({ value, label, hint }) => ({
          value,
          content: (
            <span className="flex flex-col items-center gap-[3px] leading-none">
              <span className="text-[19px] max-[780px]:text-[17px]">
                {t(label)}
              </span>{' '}
              <span className="text-sm font-semibold tracking-[-0.01em] max-[780px]:text-[13px]">
                {t(hint)}
              </span>
            </span>
          ),
        }))}
        value={mode}
        onChange={creator.setMode}
        disabled={isCreating}
        boxClassName="h-[66px] shadow-[4px_4px_0_#000] max-[780px]:h-[60px] max-[780px]:shadow-[3px_3px_0_#000]"
        segmentClassName="min-w-0 flex-1"
      />

      <div className="relative mt-[17px] max-[780px]:mt-3.5">
        <label
          className={cn(
            'field-box flex h-[62px] items-center gap-3.5 rounded-[10px] border-[3px] border-black pl-[19px] text-[19px] max-[780px]:h-[54px] max-[780px]:gap-2.5 max-[780px]:pl-3.5 max-[780px]:text-[17px]',
            shortUrl ? 'bg-tint' : 'bg-white',
          )}
        >
          <Link className="size-[1.2em] shrink-0" />
          <span className="sr-only">
            {t(
              shortUrl
                ? 'shortLink'
                : mode === 'static'
                  ? 'content'
                  : 'destinationUrl',
            )}
          </span>
          <input
            ref={inputRef}
            data-autofocus
            value={shortUrl ?? text}
            onChange={(event) => creator.setText(event.target.value)}
            readOnly={!!shortUrl || isCreating}
            placeholder={t(
              mode === 'static' ? 'contentPlaceholder' : 'linkPlaceholder',
            )}
            inputMode={mode === 'static' ? 'text' : 'url'}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-required="true"
            aria-invalid={notice?.type === 'error'}
            aria-describedby={`${id}-message`}
            className="h-full min-w-0 flex-1 text-ellipsis rounded-r-[7px] bg-transparent pr-[49px] placeholder:text-[#65656e] placeholder-shown:pr-3"
          />
        </label>
        {shortUrl ? (
          <button
            type="button"
            aria-label={t('copyLink')}
            title={t('copyLink')}
            onClick={handleCopy}
            className={fieldButton}
          >
            <Copy className="size-5" />
          </button>
        ) : (
          text &&
          !isCreating && (
            <button
              type="button"
              aria-label={t('clearInput')}
              onClick={creator.clear}
              className={fieldButton}
            >
              <Close className="size-5" />
            </button>
          )
        )}
      </div>

      <div className="mt-[17px] flex items-center gap-3.5 max-[780px]:mt-3.5 max-[780px]:gap-[13px]">
        {/* One button for every step, so it keeps the focus between them. */}
        <Button
          type="submit"
          variant={variant}
          size="lg"
          disabled={creator.isBlocked}
          aria-busy={isPending}
          className="min-w-0 flex-1"
        >
          <StepIcon />
          {t(isDialog && step === 'download' ? 'download' : label)}
          {isPending && <LoadingDots />}
        </Button>
        {step === 'download' && (
          <div className="field-box relative h-[62px] rounded-[10px] border-[3px] border-black bg-white text-[19px] shadow-[5px_5px_0_#000] max-[1020px]:text-lg max-[780px]:h-[54px] max-[780px]:text-[17px] max-[370px]:text-[15px]">
            <Select
              aria-label={t('downloadFormat')}
              value={creator.format}
              onChange={(event) =>
                creator.setFormat(event.target.value as Format)
              }
              className="h-full cursor-pointer appearance-none rounded-[7px] bg-transparent pl-[18px] pr-[42px] font-extrabold max-[1020px]:pl-[13px] max-[1020px]:pr-9 max-[370px]:pl-[9px] max-[370px]:pr-[29px]"
            >
              {Object.keys(FORMATS).map((name) => (
                <option key={name}>{name}</option>
              ))}
            </Select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-[18px] -translate-y-1/2 max-[1020px]:right-2.5 max-[370px]:right-1.5" />
          </div>
        )}
      </div>

      {/* Always mounted so screen readers announce each message. */}
      <div className="flex min-h-[57px] flex-wrap content-start gap-x-4 pt-[15px] text-pretty text-[15px] font-semibold leading-[1.4] tracking-[-0.01em]">
        <div id={`${id}-message`}>
          <p role="alert" className="font-bold text-[#930025]">
            {notice?.type === 'error' && message}
          </p>
          <output>{notice?.type === 'status' && message}</output>
          {help && t(help)}
        </div>
        {shortUrl && (
          <button
            type="button"
            onClick={creator.clear}
            className="font-extrabold underline underline-offset-4"
          >
            {t('createAnother')}
          </button>
        )}
        {(shortUrl || notice?.limit !== undefined) && pathname !== '/qr' && (
          <RouterLink
            to="/qr"
            className="font-extrabold underline underline-offset-4"
          >
            {t('myQrCodes')}
          </RouterLink>
        )}
      </div>
    </form>
  )
}
