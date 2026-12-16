import { type FormEvent, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

import { Plug } from '@/components/icons/plug'
import { Plus } from '@/components/icons/plus'
import { LoadingDots } from '@/components/shared/loading-dots'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createApiKey, listApiKeys } from '@/data/functions/api-key.functions'
import type { ClientApiKey } from '@/data/models/IApiKey'
import type { MessageKey } from '@/i18n/messages'
import { useTranslations } from '@/i18n/provider'
import { KeyItem } from './key-item'
import { type KeyAction, KeyActionDialog } from './key-action-dialog'
import { SecretCard } from './secret-card'

const empty =
  'rounded-[14px] border-[3px] border-dashed border-black bg-white/80 px-5 py-9 text-center font-semibold'

type Props = {
  /** null when the keys could not be loaded */
  initialKeys: ClientApiKey[] | null
}

export function ApiKeyManager({ initialKeys }: Props) {
  const t = useTranslations()
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLElement>(null)
  const [keys, setKeys] = useState(initialKeys)
  const [name, setName] = useState('')
  const [secret, setSecret] = useState<{ id: string; value: string } | null>(
    null,
  )
  const [confirming, setConfirming] = useState<{
    item: ClientApiKey
    action: KeyAction
  } | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [pending, setPending] = useState<'create' | 'refresh' | null>(null)
  const [createError, setCreateError] = useState<MessageKey | null>(null)
  const [refreshError, setRefreshError] = useState(false)

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    if (!name.trim()) {
      setCreateError('apiKeyInvalidName')
      inputRef.current?.focus()
      return
    }

    setPending('create')
    setCreateError(null)
    try {
      const result = await createApiKey({ data: name })
      if (!result.ok) {
        setCreateError(
          result.error === 'key_limit'
            ? 'apiKeyLimit'
            : result.error === 'invalid_name'
              ? 'apiKeyInvalidName'
              : 'apiKeyError',
        )
        return
      }
      setSecret({ id: result.data.metadata.id, value: result.data.key })
      setName('')
      const listed = await listApiKeys()
      if (listed.ok) setKeys(listed.data)
      else
        setKeys((current) =>
          current ? [result.data.metadata, ...current] : null,
        )
    } catch {
      setCreateError('apiKeyError')
    } finally {
      setPending(null)
    }
  }

  async function handleRefresh() {
    if (pending) return
    setPending('refresh')
    setRefreshError(false)
    try {
      const result = await listApiKeys()
      if (result.ok) setKeys(result.data)
      else setRefreshError(true)
    } catch {
      setRefreshError(true)
    } finally {
      setPending(null)
    }
  }

  function openDialog(item: ClientApiKey, action: KeyAction) {
    // Cleared so a second removal is announced again.
    setAnnouncement('')
    setConfirming({ item, action })
  }

  function handleDone({
    item: { id },
    action,
  }: { item: ClientApiKey; action: KeyAction }) {
    // Flushed so the dialog has already given focus back to its opener, which
    // then goes away. Move focus somewhere stable.
    flushSync(() => setConfirming(null))
    listRef.current?.focus()
    setKeys((current) => {
      if (!current) return null
      if (action === 'remove') return current.filter((key) => key.id !== id)
      return current.map((key) =>
        key.id === id ? { ...key, revokedAt: new Date().toISOString() } : key,
      )
    })
    if (action === 'remove') setAnnouncement(t('apiKeyRemoved'))
    if (secret?.id === id) setSecret(null)
  }

  return (
    <>
      <section
        aria-labelledby="api-keys-title"
        className="grid grid-cols-2 items-center gap-x-12 gap-y-6 rounded-[14px] border-[3px] border-black bg-blush p-[30px] shadow-[5px_5px_0_#000] max-[930px]:grid-cols-1 max-[700px]:rounded-xl max-[700px]:border-[2.5px] max-[700px]:p-[18px] max-[700px]:shadow-[4px_4px_0_#000]"
      >
        <div>
          <h2
            id="api-keys-title"
            className="flex items-center gap-[17px] text-[clamp(30px,3.2vw,42px)] leading-none max-[700px]:gap-3.5"
          >
            <span className="grid size-[50px] shrink-0 -rotate-6 place-items-center rounded-[10px] border-[2.5px] border-black bg-white shadow-[3px_3px_0_#000] max-[700px]:size-[42px]">
              <Plug className="size-[30px] max-[700px]:size-[25px]" />
            </span>
            {t('apiKeys')}
          </h2>
          <p className="mt-[18px] max-w-[560px] text-pretty text-[17px] leading-[1.45] max-[700px]:mt-4 max-[700px]:text-base">
            {t('apiKeysHelp')}
          </p>
        </div>

        <form noValidate onSubmit={handleCreate}>
          <label
            htmlFor="api-key-name"
            className="mb-2 block font-extrabold tracking-[-0.015em]"
          >
            {t('apiKeyName')}
          </label>
          <div className="flex gap-3.5 max-[700px]:flex-col">
            <Input
              ref={inputRef}
              id="api-key-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setCreateError(null)
              }}
              placeholder={t('apiKeyNamePlaceholder')}
              autoComplete="off"
              maxLength={80}
              readOnly={pending === 'create'}
              aria-required="true"
              aria-invalid={!!createError}
              aria-describedby="api-key-error"
              className="h-[51px] min-w-0 flex-1 rounded-[10px] border-[3px] px-4 font-semibold tracking-[-0.01em] placeholder:text-[#67646e] max-[700px]:h-[45px] max-[700px]:flex-none max-[700px]:rounded-base max-[700px]:border-2 max-[700px]:px-3"
            />
            <Button
              type="submit"
              variant="cta"
              disabled={pending === 'refresh'}
              aria-busy={pending === 'create'}
            >
              <Plus />
              {t('apiKeyCreate')}
              {pending === 'create' && <LoadingDots />}
            </Button>
          </div>
          <p
            id="api-key-error"
            role="alert"
            className="text-[15px] font-bold text-[#930025] [&:not(:empty)]:pt-2.5"
          >
            {createError && t(createError)}
          </p>
        </form>
      </section>

      {secret && (
        <SecretCard
          // Remounts for each new key, so focus moves to it.
          key={secret.id}
          apiKey={secret.value}
          onDismiss={() => {
            setSecret(null)
            listRef.current?.focus()
          }}
        />
      )}

      <section
        ref={listRef}
        tabIndex={-1}
        aria-labelledby="your-api-keys-title"
        aria-busy={pending !== null}
        className="mb-14 mt-11 focus:outline-none max-[700px]:mb-10 max-[700px]:mt-8"
      >
        <div className="mb-[19px] flex items-center justify-between gap-4 max-[700px]:mb-4">
          <h2
            id="your-api-keys-title"
            className="text-[33px] leading-none max-[700px]:text-[25px]"
          >
            {t('apiKeyYours')}
          </h2>
          <Button
            variant="neutral"
            size="sm"
            disabled={pending === 'create'}
            aria-busy={pending === 'refresh'}
            onClick={handleRefresh}
          >
            {t('apiKeyRefresh')}
            {pending === 'refresh' && <LoadingDots />}
          </Button>
        </div>
        <p
          role="alert"
          className="text-[15px] font-bold text-[#930025] [&:not(:empty)]:pb-4"
        >
          {refreshError && t('apiKeyError')}
        </p>
        {keys === null ? (
          <p role="alert" className={empty}>
            {t('apiKeyLoadError')}
          </p>
        ) : keys.length === 0 ? (
          <p className={empty}>{t('apiKeyEmpty')}</p>
        ) : (
          <ul className="grid gap-[18px] max-[700px]:gap-4">
            {/* Active keys first; revoked ones sink to the bottom. Stable sort keeps each group's order. */}
            {[...keys]
              .sort((a, b) => Number(!!a.revokedAt) - Number(!!b.revokedAt))
              .map((item) => (
                <KeyItem
                  key={item.id}
                  item={item}
                  disabled={pending !== null}
                  onRevoke={() => openDialog(item, 'revoke')}
                  onRemove={() => openDialog(item, 'remove')}
                />
              ))}
          </ul>
        )}
        {/* Always mounted so screen readers announce each removal. */}
        <output className="sr-only">{announcement}</output>
      </section>

      {confirming && (
        <KeyActionDialog
          item={confirming.item}
          action={confirming.action}
          onClose={() => setConfirming(null)}
          onDone={() => handleDone(confirming)}
        />
      )}
    </>
  )
}
