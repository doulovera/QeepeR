import { useEffect, useRef, useState } from 'react'

import { Check } from '@/components/icons/check'
import { Copy } from '@/components/icons/copy'
import { Button } from '@/components/ui/button'
import type { MessageKey } from '@/i18n/messages'
import { useTranslations } from '@/i18n/provider'
import { cn } from '@/lib'

type ClientCommand = {
  title: string
  command: string
  color: string
  hint?: MessageKey
}

function getClientCommands(apiKey: string): ClientCommand[] {
  const url = `${window.location.origin}/api/mcp`
  return [
    {
      title: 'Claude Code',
      command: `claude mcp add --transport http qeeper ${url} --header "Authorization: Bearer ${apiKey}"`,
      color: 'bg-blush',
    },
    {
      title: 'Codex',
      command: `export QEEPER_API_KEY="${apiKey}"\ncodex mcp add qeeper --url ${url} --bearer-token-env-var QEEPER_API_KEY`,
      color: 'bg-mint',
      hint: 'apiKeyCodexHint',
    },
    {
      // Hermes only takes the key interactively and stores it in ~/.hermes/.env.
      title: 'Hermes',
      command: `hermes mcp add qeeper --url ${url} --auth header`,
      color: 'bg-main',
      hint: 'apiKeyHermesHint',
    },
  ]
}

type Props = {
  apiKey: string
  onDismiss: () => void
}

/** Shows a new key, which cannot be read again, and how to set it up. */
export function SecretCard({ apiKey, onDismiss }: Props) {
  const t = useTranslations()
  const ref = useRef<HTMLElement>(null)
  // What was copied last, or could not be: the key or the name of a client.
  const [copy, setCopy] = useState<{ id: string; ok: boolean } | null>(null)

  useEffect(() => ref.current?.focus(), [])

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopy({ id, ok: true })
    } catch {
      setCopy({ id, ok: false })
    }
  }

  const renderCopyable = (
    id: string,
    text: string,
    label: MessageKey,
    isKey = false,
  ) => {
    const isCopied = copy?.id === id && copy.ok
    return (
      <>
        <div className="joined rounded-[10px] p-0.5">
          <code
            className={cn(
              'flex min-w-0 flex-1 select-all items-center whitespace-pre-wrap rounded-l-base bg-white px-3.5 py-3 leading-[1.5] [overflow-wrap:anywhere]',
              isKey
                ? 'text-[17px] font-bold max-[700px]:text-[15px]'
                : 'text-[13px]',
            )}
          >
            {text}
          </code>
          <button
            type="button"
            onClick={() => handleCopy(id, text)}
            aria-label={isKey ? undefined : `${t(label)}: ${id}`}
            title={isKey ? undefined : t(label)}
            className={cn(
              'focus-inset flex shrink-0 items-center gap-2 rounded-r-base px-3.5 text-[15px] font-extrabold tracking-[-0.015em]',
              isKey
                ? 'bg-main hover:bg-[#c7b0ff]'
                : 'bg-tint hover:bg-[#ffec9d]',
            )}
          >
            {isCopied ? (
              <Check className="size-5" />
            ) : (
              <Copy className="size-5" />
            )}
            {isKey && (
              <span className="max-[700px]:sr-only">
                {t(isCopied ? 'apiKeyCopied' : label)}
              </span>
            )}
          </button>
        </div>
        {copy?.id === id && !copy.ok && (
          <p role="alert" className="pt-2 text-[15px] font-bold text-[#930025]">
            {t('apiKeyCopyError')}
          </p>
        )}
      </>
    )
  }

  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-labelledby="new-api-key-title"
      className="joined mt-[26px] flex-col gap-[3px] rounded-[14px] p-[3px] shadow-[5px_5px_0_#000] focus:outline-none max-[700px]:mt-5 max-[700px]:shadow-[4px_4px_0_#000]"
    >
      <div className="rounded-t-[11px] bg-[#ffdf57] p-[27px] max-[700px]:p-4">
        <div className="mb-[18px] flex items-start justify-between gap-4">
          <h2
            id="new-api-key-title"
            className="text-balance text-[33px] leading-[1.05] max-[700px]:text-[25px]"
          >
            {t('apiKeyCopyNow')} {t('apiKeyShownOnce')}
          </h2>
          <Button variant="neutral" size="sm" onClick={onDismiss}>
            {t('apiKeyDismiss')}
          </Button>
        </div>
        {renderCopyable('key', apiKey, 'apiKeyCopy', true)}
      </div>

      <div className="rounded-b-[11px] bg-white p-[27px] max-[700px]:p-4">
        <h3 className="text-[27px] leading-none max-[700px]:text-[22px]">
          {t('apiKeyConnect')}
        </h3>
        <ul className="mt-5 grid gap-5">
          {getClientCommands(apiKey).map(({ title, command, color, hint }) => (
            <li key={title}>
              <p
                className={cn(
                  'mb-2 w-fit rounded-[22px] border-2 border-black px-3 py-[3px] text-sm font-extrabold',
                  color,
                )}
              >
                {title}
              </p>
              {renderCopyable(title, command, 'apiKeyCommandCopy')}
              {hint && (
                <p className="mt-2 text-sm leading-[1.45] text-[#4b4654]">
                  {t(hint)}
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Always mounted so screen readers announce each copy. */}
      <output className="sr-only">{copy?.ok && t('apiKeyCopied')}</output>
    </section>
  )
}
