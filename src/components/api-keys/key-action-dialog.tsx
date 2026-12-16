import { useState } from 'react'

import { LoadingDots } from '@/components/shared/loading-dots'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import {
  removeRevokedApiKey,
  revokeApiKey,
} from '@/data/functions/api-key.functions'
import type { ClientApiKey } from '@/data/models/IApiKey'
import type { MessageKey } from '@/i18n/messages'
import { useTranslations } from '@/i18n/provider'

export type KeyAction = 'revoke' | 'remove'

const ACTIONS = {
  revoke: {
    run: revokeApiKey,
    title: 'apiKeyConfirmRevoke',
    help: 'apiKeyRevokeHelp',
    confirm: 'apiKeyRevokeConfirm',
  },
  remove: {
    run: removeRevokedApiKey,
    title: 'apiKeyConfirmRemove',
    help: 'apiKeyRemoveHelp',
    confirm: 'apiKeyRemoveConfirm',
  },
} as const

type Props = {
  item: ClientApiKey
  action: KeyAction
  onClose: () => void
  onDone: () => void
}

/** Confirms revoking an active key, or removing one already revoked. */
export function KeyActionDialog({ item, action, onClose, onDone }: Props) {
  const t = useTranslations()
  const { run, title, help, confirm } = ACTIONS[action]
  const [error, setError] = useState<MessageKey | null>(null)
  const [isPending, setIsPending] = useState(false)

  const handleConfirm = async () => {
    if (isPending) return
    setIsPending(true)
    setError(null)
    try {
      const result = await run({ data: item.id })
      // A key that is already gone needs no removing.
      if (result.ok || (action === 'remove' && result.error === 'not_found'))
        onDone()
      else
        setError(
          result.error === 'not_revoked' ? 'apiKeyRemoveActive' : 'apiKeyError',
        )
    } catch {
      setError('apiKeyError')
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Dialog title={t(title)} onClose={onClose} busy={isPending}>
      <p className="font-extrabold">{item.name}</p>
      <code className="text-sm text-[#575260]">{item.prefix}…</code>
      <p className="mt-3 text-[15px] text-[#4b4654]">{t(help)}</p>
      {error && (
        <p role="alert" className="mt-3 text-[15px] font-bold text-[#930025]">
          {t(error)}
        </p>
      )}
      <Button
        variant="destructive"
        aria-busy={isPending}
        onClick={handleConfirm}
        className="mt-4 w-full"
      >
        {t(confirm)}
        {isPending && <LoadingDots />}
      </Button>
    </Dialog>
  )
}
