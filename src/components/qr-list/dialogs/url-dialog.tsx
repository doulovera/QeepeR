import { useState } from 'react'

import { LoadingDots } from '@/components/shared/loading-dots'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { updateUrlDynamicQR } from '@/data/functions/qr.functions'
import type { ClientIQRS } from '@/data/models/IQRs'
import type { MessageKey } from '@/i18n/messages'
import { useTranslations } from '@/i18n/provider'
import { toWebUrl } from '@/utils/to-web-url'

type Props = {
  item: ClientIQRS
  onClose: () => void
  onDone: (message: MessageKey) => void
}

export function UrlDialog({ item, onClose, onDone }: Props) {
  const t = useTranslations()
  const [value, setValue] = useState(item.destinationUrl)
  const [error, setError] = useState<MessageKey | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return

    const url = toWebUrl(value)
    if (!url) {
      setError('invalidUrl')
      event.currentTarget.querySelector('input')?.focus()
      return
    }
    if (url === item.destinationUrl) return onClose()

    setIsSaving(true)
    setError(null)
    try {
      if (await updateUrlDynamicQR({ data: { key: item.alias, url } }))
        onDone('toastUpdated')
      else setError('updateFailed')
    } catch {
      setError('updateFailed')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog title={t('editDestination')} onClose={onClose} busy={isSaving}>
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
          {error && t(error)}
        </p>
        <p id="url-help" className="mt-4 text-[15px] text-[#4b4654]">
          {t('editHelp')}
        </p>
        <Button
          type="submit"
          variant="cta"
          aria-busy={isSaving}
          className="mt-4 w-full"
        >
          {t('save')}
          {isSaving && <LoadingDots />}
        </Button>
      </form>
    </Dialog>
  )
}
