let authModulesPromise: Promise<
  [typeof import('firebase/auth'), typeof import('@/lib/firebase/client')]
> | null = null

function loadAuthModules() {
  if (!authModulesPromise) {
    authModulesPromise = Promise.all([
      import('firebase/auth'),
      import('@/lib/firebase/client'),
    ])
  }
  return authModulesPromise
}

/** Prefetch Firebase Auth lazily when the user shows intent to sign in. */
export function preloadAuth(): void {
  void loadAuthModules()
}

export async function logInWithGoogle(): Promise<boolean> {
  try {
    const [{ GoogleAuthProvider, signInWithPopup }, { auth }] =
      await loadAuthModules()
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
      body: JSON.stringify({ idToken }),
    })

    const data: { success: boolean; message: string } = await response.json()

    if (!response.ok) {
      throw new Error(data.message)
    }

    return data.success
  } catch (error) {
    console.error(error)
    return false
  }
}

export async function logOut(): Promise<boolean> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    return true
  } catch {
    return false
  }
}
