'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Check } from '@/components/icons/check'
import { ClipboardCopy } from '@/components/icons/clipboard-copy'
import { LoadingDots } from '@/components/shared/loading-dots'
import { Button } from '@/components/ui/button'
import { logInWithGoogle, preloadAuth } from '@/data/services/auth-service'
import type { MessageKey } from '@/i18n/messages'
import { useTranslations } from '@/i18n/provider'
import { cn } from '@/lib'
import {
  getMcpClientCommands,
  MCP_TOOLS,
  type McpClientId,
} from '@/utils/mcp-clients'

const PLACEHOLDER_KEY = 'qk_live_your_key'

const CAPABILITIES: ReadonlyArray<{
  title: MessageKey
  body: MessageKey
  borderClass: string
}> = [
  {
    title: 'mcpStaticTitle',
    body: 'mcpStaticBody',
    borderClass: 'sm:border-b-2 sm:border-r-2 sm:border-black',
  },
  {
    title: 'mcpDynamicTitle',
    body: 'mcpDynamicBody',
    borderClass: 'sm:border-b-2 sm:border-black',
  },
  {
    title: 'mcpManageTitle',
    body: 'mcpManageBody',
    borderClass: 'sm:border-r-2 sm:border-black',
  },
  {
    title: 'mcpKeysTitle',
    body: 'mcpKeysBody',
    borderClass: '',
  },
]

interface Props {
  isUserLogged: boolean
  origin: string
}

export function McpShowcase({ isUserLogged, origin }: Props) {
  const t = useTranslations()
  const [selectedClient, setSelectedClient] =
    useState<McpClientId>('claude-code')
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState(false)
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [displayOrigin, setDisplayOrigin] = useState(origin)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (window.location.origin && window.location.origin !== displayOrigin) {
      setDisplayOrigin(window.location.origin)
    }
  }, [displayOrigin])

  const commands = useMemo(
    () => getMcpClientCommands(displayOrigin, PLACEHOLDER_KEY),
    [displayOrigin],
  )
  const activeCommand =
    commands.find((item) => item.id === selectedClient) ?? commands[0]

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
  }, [])

  const handleSelectClient = (id: McpClientId) => {
    setSelectedClient(id)
    setCopied(false)
    setCopyError(false)
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
  }

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(activeCommand.command)
      setCopied(true)
      setCopyError(false)
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopyError(true)
    }
  }

  const handleSignIn = async () => {
    if (isSigningIn) return
    setIsSigningIn(true)
    try {
      const ok = await logInWithGoogle()
      if (ok) {
        window.location.assign('/profile')
        return
      }
    } finally {
      setIsSigningIn(false)
    }
  }

  return (
    <section
      aria-labelledby="mcp-heading"
      className="relative mx-auto mb-8 w-full max-w-6xl sm:mb-12"
    >
      <div className="mb-6 flex flex-col gap-3 sm:mb-8">
        <h2
          id="mcp-heading"
          className="text-4xl font-black uppercase leading-[0.94] sm:text-5xl lg:text-6xl"
        >
          {t('mcpHeading')}
        </h2>
        <p className="max-w-[58ch] text-base font-bold leading-7 sm:text-lg">
          {t('mcpDescription')}
        </p>
      </div>

      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -left-14 hidden h-28 w-28 bg-[radial-gradient(#000_2px,transparent_2px)] [background-size:20px_20px] lg:block"
        />

        <div className="relative grid grid-cols-1 border-4 border-black bg-white shadow-[10px_10px_0_#000] sm:shadow-[16px_16px_0_#000] lg:grid-cols-[1.02fr_0.98fr]">
          <div className="flex min-w-0 flex-col">
            <div className="grid flex-1 grid-cols-1 divide-y-2 divide-black sm:grid-cols-2 sm:divide-y-0">
              {CAPABILITIES.map((item) => (
                <div
                  key={item.title}
                  className={cn(
                    'flex flex-col gap-2 p-5 sm:p-6',
                    item.borderClass,
                  )}
                >
                  <h3 className="text-lg font-black uppercase leading-snug sm:text-xl">
                    {t(item.title)}
                  </h3>
                  <p className="text-sm font-medium leading-6 text-black/80">
                    {t(item.body)}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-auto flex flex-col gap-4 border-t-4 border-black bg-main/15 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <p className="max-w-[36ch] text-sm font-bold leading-5">
                {t(isUserLogged ? 'mcpCtaLoggedInHelp' : 'mcpCtaLoggedOutHelp')}
              </p>
              {isUserLogged ? (
                <Button
                  asChild
                  className="h-12 shrink-0 rounded-none border-4 px-5 text-sm font-black uppercase shadow-[6px_6px_0_#000] sm:text-base"
                >
                  <Link href="/profile">{t('mcpCtaLoggedIn')}</Link>
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleSignIn}
                  onMouseEnter={preloadAuth}
                  onFocus={preloadAuth}
                  disabled={isSigningIn}
                  aria-busy={isSigningIn}
                  className="h-12 shrink-0 rounded-none border-4 px-5 text-sm font-black uppercase shadow-[6px_6px_0_#000] sm:text-base"
                >
                  {isSigningIn ? (
                    <>
                      <LoadingDots className="h-5 items-center [&>span]:size-1.5" />
                      <span className="sr-only">{t('mcpCtaLoggedOut')}</span>
                    </>
                  ) : (
                    t('mcpCtaLoggedOut')
                  )}
                </Button>
              )}
            </div>
          </div>

          <div className="flex min-w-0 flex-col border-t-4 border-black bg-black text-white lg:border-l-4 lg:border-t-0">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-4 border-black bg-main px-5 py-3 text-black">
              <code className="font-mono text-xs font-black sm:text-sm">
                POST /api/mcp
              </code>
              <span className="border-2 border-black bg-white px-2.5 py-0.5 text-xs font-black">
                {t('mcpNoInstall')}
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between gap-6 p-5 sm:p-6">
              <div className="flex flex-col gap-4">
                <div
                  role="tablist"
                  aria-label={t('mcpClientsLabel')}
                  className="flex flex-wrap gap-2"
                >
                  {commands.map((item) => {
                    const isSelected = item.id === activeCommand.id
                    return (
                      <button
                        key={item.id}
                        id={`mcp-tab-${item.id}`}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        aria-controls={`mcp-panel-${item.id}`}
                        onClick={() => handleSelectClient(item.id)}
                        className={cn(
                          'border-2 px-3 py-1.5 text-xs font-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:text-sm',
                          isSelected
                            ? 'border-chart-2 bg-chart-2 text-black'
                            : 'border-white/35 bg-transparent text-white hover:border-white',
                        )}
                      >
                        {item.title}
                      </button>
                    )
                  })}
                </div>

                <div
                  id={`mcp-panel-${activeCommand.id}`}
                  role="tabpanel"
                  aria-labelledby={`mcp-tab-${activeCommand.id}`}
                  className="flex flex-col gap-3"
                >
                  <div className="flex items-stretch border-2 border-white/30 bg-white/[0.06]">
                    <pre className="min-w-0 flex-1 overflow-x-auto p-3.5 font-mono text-xs leading-6 text-white sm:text-[13px]">
                      <code className="select-all">{activeCommand.command}</code>
                    </pre>
                    <button
                      type="button"
                      onClick={handleCopyCommand}
                      aria-label={`${t('apiKeyCommandCopy')}: ${activeCommand.title}`}
                      title={t('apiKeyCommandCopy')}
                      className="flex shrink-0 items-center gap-1.5 border-l-2 border-white/30 px-3 text-xs font-black text-white transition-colors hover:bg-white hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
                    >
                      {copied ? (
                        <>
                          <Check className="size-4" />
                          <span>{t('apiKeyCopied')}</span>
                        </>
                      ) : (
                        <ClipboardCopy
                          color="currentColor"
                          className="size-4"
                        />
                      )}
                    </button>
                  </div>

                  <p className="text-xs leading-5 text-white/75" aria-live="polite">
                    {copyError
                      ? t('apiKeyCopyError')
                      : activeCommand.hint
                        ? t(activeCommand.hint)
                        : t('mcpDefaultHint')}
                  </p>
                </div>
              </div>

              <div className="border-t-2 border-white/20 pt-5">
                <p className="mb-3 text-xs font-black text-white/80">
                  {t('mcpToolsHeading')}
                </p>
                <ul className="flex flex-wrap gap-2">
                  {MCP_TOOLS.map((tool) => (
                    <li
                      key={tool}
                      className="border border-white/25 bg-white/[0.06] px-2.5 py-1 font-mono text-xs text-chart-4"
                    >
                      {tool}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
