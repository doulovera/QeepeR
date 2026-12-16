import { useRouter } from '@tanstack/react-router'
import {
  type ReactNode,
  type RefObject,
  createContext,
  useContext,
  useRef,
} from 'react'

import {
  signIn as createSession,
  signOut,
} from '@/data/functions/session.functions'
import { getGoogleIdToken } from '@/lib/firebase/client'

export type LogInResult = 'ok' | 'cancelled' | 'failed'

const CANCELLED_CODES = [
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/user-cancelled',
]

type Session = {
  isSignedIn: boolean
  signIn: () => Promise<LogInResult>
  logOut: () => Promise<boolean>
  endSession: () => Promise<void>
  hasDraftRef: RefObject<boolean>
}

const SessionContext = createContext<Session | null>(null)

export function SessionProvider({
  children,
  isSignedIn,
}: {
  children: ReactNode
  isSignedIn: boolean
}) {
  const router = useRouter()
  const hasDraftRef = useRef(false)

  const signIn = async (): Promise<LogInResult> => {
    try {
      await createSession({ data: await getGoogleIdToken() })
    } catch (error) {
      const code = (error as { code?: string } | null)?.code ?? ''
      if (CANCELLED_CODES.includes(code)) return 'cancelled'
      console.error(error)
      return 'failed'
    }
    await router.invalidate()
    return 'ok'
  }

  const logOut = async () => {
    try {
      await signOut()
    } catch {
      return false
    }
    await router.invalidate()
    return true
  }

  return (
    <SessionContext.Provider
      value={{
        isSignedIn,
        signIn,
        logOut,
        endSession: () => router.invalidate(),
        hasDraftRef,
      }}
    >
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession needs a SessionProvider')
  return session
}
