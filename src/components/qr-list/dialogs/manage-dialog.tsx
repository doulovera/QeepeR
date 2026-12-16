import { useState } from 'react'

import { Check } from '@/components/icons/check'
import { Delete } from '@/components/icons/delete'
import { Pause } from '@/components/icons/pause'
import { LoadingDots } from '@/components/shared/loading-dots'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import {
  deleteDynamicQR,
  disableDynamicQR,
  enableDynamicQR,
} from '@/data/functions/qr.functions'
import type { ClientIQRS } from '@/data/models/IQRs'
import type { MessageKey } from '@/i18n/messages'
import { useTranslations } from '@/i18n/provider'
import { displayUrl } from '@/utils/display-url'

type Action = 'enable' | 'disable' | 'delete'

const COPY = {
  enable: {
    title: 'confirmEnable',
    help: 'enableHelp',
    button: 'enableQr',
    done: 'toastEnabled',
  },
  disable: {
    title: 'confirmDisable',
    help: 'disableHelp',
    button: 'disableQr',
    done: 'toastDisabled',
  },
  delete: {
    title: 'confirmDelete',
    help: 'deleteHelp',
    button: 'deleteQr',
    done: 'toastDeleted',
  },
} as const satisfies Record<Action, Record<string, MessageKey>>

type Props = {
  item: ClientIQRS
  /** The plan's active limit, when there are no free slots to enable a code */
  reachedLimit: number | null
  onClose: () => void
  onDone: (message: MessageKey) => void
}

export function ManageDialog({ item, reachedLimit, onClose, onDone }: Props) {
  const t = useTranslations()
  const [action, setAction] = useState<Action | null>(null)
  // Set once the server or the list says there are no active slots left.
  const [limit, setLimit] = useState<number | null>(null)
  const [hasFailed, setHasFailed] = useState(false)
  const [isPending, setIsPending] = useState(false)
  const url = <p className="text-[15px]">{displayUrl(item.destinationUrl)}</p>

  const run = async (chosen: Action) => {
    const data = item.alias
    if (chosen === 'delete') return deleteDynamicQR({ data })
    if (chosen === 'disable') return disableDynamicQR({ data })
    const result = await enableDynamicQR({ data })
    if (!result.ok && 'limit' in result) setLimit(result.limit)
    return result.ok
  }

  const handleConfirm = async (chosen: Action) => {
    if (isPending) return
    setIsPending(true)
    setHasFailed(false)
    try {
      if (await run(chosen)) onDone(COPY[chosen].done)
      else setHasFailed(true)
    } catch {
      setHasFailed(true)
    } finally {
      setIsPending(false)
    }
  }

  if (limit !== null) {
    return (
      <Dialog key="limit" title={t('activeLimitTitle')} onClose={onClose}>
        <p className="text-[15px]">
          {t('enableLimit').replace('{limit}', String(limit))}
        </p>
      </Dialog>
    )
  }

  if (!action) {
    return (
      <Dialog key="menu" title={t('manageQr')} onClose={onClose}>
        {url}
        <Button
          variant="neutral"
          onClick={() => {
            if (item.disabled && reachedLimit !== null) setLimit(reachedLimit)
            else setAction(item.disabled ? 'enable' : 'disable')
          }}
          className="mt-4 w-full"
        >
          {item.disabled ? <Check /> : <Pause />}
          {t(item.disabled ? 'enableQr' : 'disableQr')}
        </Button>
        <Button
          variant="destructive"
          onClick={() => setAction('delete')}
          className="mt-4 w-full"
        >
          <Delete />
          {t('deleteQr')}
        </Button>
      </Dialog>
    )
  }

  // The key remounts the dialog, so focus starts over on the confirmation.
  return (
    <Dialog
      key={action}
      title={t(COPY[action].title)}
      onClose={onClose}
      busy={isPending}
    >
      {url}
      <p className="mt-3 text-[15px] text-[#4b4654]">{t(COPY[action].help)}</p>
      {hasFailed && (
        <p role="alert" className="mt-3 text-[15px] font-bold text-[#930025]">
          {t('actionFailed')}
        </p>
      )}
      <Button
        variant={action === 'delete' ? 'destructive' : 'cta'}
        aria-busy={isPending}
        onClick={() => handleConfirm(action)}
        className="mt-4 w-full"
      >
        {t(COPY[action].button)}
        {isPending && <LoadingDots />}
      </Button>
    </Dialog>
  )
}
