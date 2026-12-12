'use client'

import {
  type MutableRefObject,
  type ReactNode,
  createContext,
  useContext,
  useRef,
  useState,
} from 'react'

import { type LogInResult, logInWithGoogle } from '@/data/services/auth-service'

type Session = {
  isSignedIn: boolean
  /** Opens Google in a popup. The page never reloads, so drafts stay. */
  signIn: () => Promise<LogInResult>
  /** Call when the server no longer accepts the session. */
  endSession: () => void
  /** Whether the page has something typed that leaving it would lose */
  hasDraftRef: MutableRefObject<boolean>
}

const SessionContext = createContext<Session | null>(null)

export function SessionProvider({
  children,
  initialSignedIn,
}: {
  children: ReactNode
  initialSignedIn: boolean
}) {
  const hasDraftRef = useRef(false)
  // What happened here since the page loaded is newer than what it came with.
  const [changed, setChanged] = useState<boolean | null>(null)

  const signIn = async () => {
    const result = await logInWithGoogle()
    if (result === 'ok') setChanged(true)
    return result
  }

  return (
    <SessionContext.Provider
      value={{
        isSignedIn: changed ?? initialSignedIn,
        signIn,
        endSession: () => setChanged(false),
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
