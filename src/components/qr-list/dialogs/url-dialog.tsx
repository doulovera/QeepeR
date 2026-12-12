import { useState } from 'react'

import { LoadingDots } from '@/components/shared/loading-dots'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  createDynamicQR,
  updateUrlDynamicQR,
} from '@/data/actions/dynamic-code-actions'
import type { ClientIQRS } from '@/data/models/IQRs'
import type { MessageKey } from '@/i18n/messages'
import { useTranslations } from '@/i18n/provider'

const CREATE_ERRORS = {
  enabled_limit: 'createEnabledLimit',
  total_limit: 'createTotalLimit',
  failed: 'createFailed',
} as const satisfies Record<string, MessageKey>

/** Links without a scheme get https://. Returns null when still not a web link. */
const toWebUrl = (value: string) => {
  const trimmed = value.trim()
  const url = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`
  try {
    const { protocol, hostname } = new URL(url)
    return /^https?:$/.test(protocol) && hostname ? url : null
  } catch {
    return null
  }
}

type Props = {
  /** The code to edit. Leave out to create a new one. */
  item?: ClientIQRS
  /** The plan's active limit, when there are no free slots for a new code */
  reachedLimit?: number | null
  onClose: () => void
  onDone: (message: MessageKey) => void
}

export function UrlDialog({
  item,
  reachedLimit = null,
  onClose,
  onDone,
}: Props) {
  const t = useTranslations()
  const [value, setValue] = useState(item?.destinationUrl ?? '')
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const save = async (url: string) => {
    if (item) {
      if (await updateUrlDynamicQR(item.alias, url)) {
        onDone('toastUpdated')
      } else {
        setError(t('updateFailed'))
      }
      return
    }

    const result = await createDynamicQR(url)
    if (result.ok) return onDone('toastCreated')
    const message = t(CREATE_ERRORS[result.error])
    setError(
      'limit' in result
        ? message.replace('{limit}', String(result.limit))
        : message,
    )
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return

    const url = toWebUrl(value)
    if (!url) {
      setError(t('invalidUrl'))
      event.currentTarget.querySelector('input')?.focus()
      return
    }
    if (url === item?.destinationUrl) return onClose()

    setIsSaving(true)
    setError(null)
    try {
      await save(url)
    } catch {
      setError(t(item ? 'updateFailed' : 'createFailed'))
    } finally {
      setIsSaving(false)
    }
  }

  // `isSaving`: the list may refresh to the limit before this dialog closes.
  if (reachedLimit !== null && !isSaving) {
    return (
      <Dialog title={t('activeLimitTitle')} onClose={onClose}>
        <p className="text-[15px]">
          {t('createEnabledLimit').replace('{limit}', String(reachedLimit))}
        </p>
      </Dialog>
    )
  }

  return (
    <Dialog
      title={t(item ? 'editDestination' : 'newQr')}
      onClose={onClose}
      busy={isSaving}
    >
      <form noValidate onSubmit={handleSubmit}>
        <label htmlFor="destination-url" className="block font-semibold">
          {t('destinationUrl')}
          <Input
            id="destination-url"
            data-autofocus
            type="text"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="https://example.com"
            value={value}
            onChange={(event) => {
              setValue(event.target.value)
              setError(null)
            }}
            readOnly={isSaving}
            aria-required="true"
            aria-invalid={!!error}
            aria-describedby="url-error url-help"
            className="mt-2"
          />
        </label>
        <p
          id="url-error"
          role="alert"
          className="text-[15px] font-bold text-[#930025] [&:not(:empty)]:mt-2"
        >
          {error}
        </p>
        <p id="url-help" className="mt-4 text-[15px] text-[#4b4654]">
          {t(item ? 'editHelp' : 'createHelp')}
        </p>
        <Button
          type="submit"
          variant="cta"
          aria-busy={isSaving}
          className="mt-4 w-full"
        >
          {t(item ? 'save' : 'createQr')}
          {isSaving && <LoadingDots />}
        </Button>
      </form>
    </Dialog>
  )
}
