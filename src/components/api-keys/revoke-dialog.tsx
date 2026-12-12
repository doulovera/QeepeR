import { useState } from 'react'

import { LoadingDots } from '@/components/shared/loading-dots'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { revokeApiKey } from '@/data/actions/api-key-actions'
import type { ClientApiKey } from '@/data/models/IApiKey'
import { useTranslations } from '@/i18n/provider'

type Props = {
  item: ClientApiKey
  onClose: () => void
  onRevoked: () => void
}

export function RevokeDialog({ item, onClose, onRevoked }: Props) {
  const t = useTranslations()
  const [hasFailed, setHasFailed] = useState(false)
  const [isPending, setIsPending] = useState(false)

  const handleConfirm = async () => {
    if (isPending) return
    setIsPending(true)
    setHasFailed(false)
    try {
      const result = await revokeApiKey(item.id)
      if (result.ok) onRevoked()
      else setHasFailed(true)
    } catch {
      setHasFailed(true)
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Dialog
      title={t('apiKeyConfirmRevoke')}
      onClose={onClose}
      busy={isPending}
    >
      <p className="font-extrabold">{item.name}</p>
      <code className="text-sm text-[#575260]">{item.prefix}…</code>
      <p className="mt-3 text-[15px] text-[#4b4654]">{t('apiKeyRevokeHelp')}</p>
      {hasFailed && (
        <p role="alert" className="mt-3 text-[15px] font-bold text-[#930025]">
          {t('apiKeyError')}
        </p>
      )}
      <Button
        variant="destructive"
        aria-busy={isPending}
        onClick={handleConfirm}
        className="mt-4 w-full"
      >
        {t('apiKeyRevokeConfirm')}
        {isPending && <LoadingDots />}
      </Button>
    </Dialog>
  )
}
