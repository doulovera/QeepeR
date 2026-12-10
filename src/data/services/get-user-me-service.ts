import { cache } from 'react'
import { getUserByCookie } from '../actions/auth-actions'

type User = {
  uid: string
  email?: string
  picture?: string
  name: string
}

async function fetchUserMe(): Promise<User | null> {
  try {
    const user = await getUserByCookie()

    if (!user) {
      return null
    }

    const { uid, email, picture, name } = user
    return { uid, email, picture, name }
  } catch {
    return null
  }
}

// React.cache deduplicates calls within a single server render (Header + Hero + Mcp + Page).
export const getUserMe: () => Promise<User | null> =
  typeof cache === 'function' ? cache(fetchUserMe) : fetchUserMe
