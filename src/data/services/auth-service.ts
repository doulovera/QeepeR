import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth'
import { auth } from '@/lib/firebase/client'

export type LogInResult = 'ok' | 'cancelled' | 'failed'

/** Codes for a popup that was closed, or replaced by a newer one. */
const CANCELLED = [
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/user-cancelled',
]

export async function logInWithGoogle (): Promise<LogInResult> {
  try {
    const provider = new GoogleAuthProvider()
    const result = await signInWithPopup(auth, provider)

    if (!result) {
      throw new Error('Failed to log in with Google')
    }

    const idToken = await result.user.getIdToken()

    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ idToken })
    })

    const data: { success: boolean, message: string } = await response.json()

    if (!response.ok) {
      throw new Error(data.message)
    }

    return data.success ? 'ok' : 'failed'
  } catch (error) {
    if (CANCELLED.includes((error as { code?: string }).code ?? '')) {
      return 'cancelled'
    }
    console.error(error)
    return 'failed'
  }
}

export async function logOut (): Promise<boolean> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    return true
  } catch (error) {
    return false
  }
}
