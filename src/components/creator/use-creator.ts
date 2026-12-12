import { useRouter } from 'next/navigation'
import { useMemo, useRef, useState } from 'react'

import { useSession } from '@/components/shared/session-provider'
import { createDynamicQR } from '@/data/actions/dynamic-code-actions'
import type { MessageKey } from '@/i18n/messages'
import { downloadPng, downloadSvg } from '@/utils/download-image'
import { generateQrSvg } from '@/utils/generate-qr'
import { toWebUrl } from '@/utils/to-web-url'

export type Mode = 'static' | 'dynamic'

export const FORMATS = { PNG: downloadPng, SVG: downloadSvg } as const
export type Format = keyof typeof FORMATS

type Notice = {
  type: 'error' | 'status'
  message: MessageKey
  /** Fills in {limit} */
  limit?: number
}

const CREATE_ERRORS = {
  enabled_limit: 'createEnabledLimit',
  total_limit: 'createTotalLimit',
  unauthorized: 'sessionEnded',
  failed: 'createFailed',
} as const satisfies Record<string, MessageKey>

type Options = {
  initialMode: Mode
  /** The plan's active limit, when there are no free slots for a new code */
  reachedLimit?: number | null
  onCreated?: () => void
}

/**
 * Everything behind the QR creator. Static codes are made in the browser as the
 * user types. A dynamic code only has a QR once the server gives it a short
 * link, so until then there is none to show.
 */
export function useCreator({
  initialMode,
  reachedLimit = null,
  onCreated,
}: Options) {
  const router = useRouter()
  const { isSignedIn, signIn, endSession } = useSession()
  const inputRef = useRef<HTMLInputElement>(null)
  const signInAttemptRef = useRef(0)
  // State lags behind until the next render, too late to stop a repeated submit.
  const isLockedRef = useRef(false)
  const [mode, setMode] = useState(initialMode)
  const [text, setText] = useState('')
  const [format, setFormat] = useState<Format>('PNG')
  const [created, setCreated] = useState<{
    alias: string
    shortUrl: string
  } | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [isCreating, setIsCreating] = useState(false)

  const content = text.trim()
  const encoded = mode === 'static' ? content : created?.shortUrl
  const svg = useMemo(() => {
    if (!encoded) return null
    try {
      return generateQrSvg(encoded)
    } catch {
      return null
    }
  }, [encoded])
  const isTooLong = !!encoded && !svg

  const step =
    mode === 'static' || created
      ? 'download'
      : !isSignedIn
        ? 'signIn'
        : 'create'
  // `isCreating`: the page may refresh to the limit before the result is in.
  const blockedBy = step === 'create' && !isCreating ? reachedLimit : null

  const reject = (message: MessageKey) => {
    setNotice({ type: 'error', message })
    inputRef.current?.focus()
  }

  const handleSignIn = async () => {
    // Trying again replaces the popup, so only the last attempt counts.
    const attempt = ++signInAttemptRef.current
    setIsSigningIn(true)
    setNotice(null)
    const result = await signIn()
    if (attempt !== signInAttemptRef.current) return
    setIsSigningIn(false)
    if (result === 'ok') {
      setNotice({ type: 'status', message: 'signedIn' })
      // Updates the header and the page around the draft.
      router.refresh()
    } else if (result === 'cancelled') {
      setNotice({ type: 'status', message: 'signInCancelled' })
    } else {
      setNotice({ type: 'error', message: 'signInFailed' })
    }
  }

  const handleCreate = async () => {
    const url = toWebUrl(text)
    if (!url) return reject('invalidUrl')

    isLockedRef.current = true
    setIsCreating(true)
    setNotice(null)
    try {
      const result = await createDynamicQR(url)
      if (!result.ok) {
        if (result.error === 'unauthorized') endSession()
        setNotice({
          type: 'error',
          message: CREATE_ERRORS[result.error],
          limit: 'limit' in result ? result.limit : undefined,
        })
        return
      }
      setCreated(result.data)
      setNotice({ type: 'status', message: 'toastCreated' })
      onCreated?.()
      router.refresh()
    } catch {
      setNotice({ type: 'error', message: 'createFailed' })
    } finally {
      isLockedRef.current = false
      setIsCreating(false)
    }
  }

  const submit = () => {
    if (isLockedRef.current || blockedBy !== null) return
    if (step === 'signIn') return handleSignIn()
    if (step === 'create') return handleCreate()
    if (!content) return reject('contentRequired')
    if (!svg) return inputRef.current?.focus()
    FORMATS[format](
      mode === 'dynamic' && created ? `qeeper-${created.alias}` : 'qeeper',
      svg,
    )
  }

  return {
    mode,
    setMode: (next: Mode) => {
      setMode(next)
      setNotice(null)
    },
    text,
    setText: (next: string) => {
      setText(next)
      setNotice(null)
    },
    /** Empties the form. After creating a dynamic code, it starts another. */
    clear: () => {
      setText('')
      if (mode === 'dynamic') setCreated(null)
      setNotice(null)
      inputRef.current?.focus()
    },
    notify: (message: MessageKey) => setNotice({ type: 'status', message }),
    format,
    setFormat,
    /** The short link, while its code is the one on screen */
    shortUrl: mode === 'dynamic' ? created?.shortUrl : undefined,
    svg,
    notice: ((): Notice | null => {
      if (isTooLong) return { type: 'error', message: 'contentTooLong' }
      if (blockedBy !== null) {
        return {
          type: 'error',
          message: 'createEnabledLimit',
          limit: blockedBy,
        }
      }
      return notice
    })(),
    step,
    isSignedIn,
    isBlocked: blockedBy !== null,
    isSigningIn,
    isCreating,
    inputRef,
    submit,
  } as const
}

export type Creator = ReturnType<typeof useCreator>
