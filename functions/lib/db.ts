import type { WranglerBindings } from "../types"

export type QrResponse = string

const db = (c: { env: WranglerBindings }) => c.env.KV

const VIEWS_PREFIX = 'views:'

/**
 * Sets a value in the database.
 * @param c - The context object that includes the environment variables.
 * @param key - The key of the value.
 * @param value - The value to be set.
 * @returns A Promise that resolves when the value is set.
 */
export const set = async (c: { env: WranglerBindings }, key: string, value: QrResponse) => {
  try {
    await db(c).put(key, value)
    return true
  } catch (error) {
    console.error(error)
    return false
  }
}

/**
 * Gets a value from the KV.
 * @param c - The context object that includes the environment variables.
 * @param key - The key of the value.
 * @returns A Promise that resolves with the value.
 */
export const get = async (c: { env: WranglerBindings }, key: string): Promise<QrResponse | null> => {
  const value = await db(c).get(key)
  return value ?? null
}

/**
 * Delete a record from the database.
 * @param c - The context object that includes the environment variables.
 * @param key - The key of the value.
 * @returns A Promise that resolves with the value.
 */
export const del = async (c: { env: WranglerBindings }, key: string): Promise<boolean> => {
  await db(c).delete(key)
  return true
}

// Older links use a numeric value as both the opt-in and the starting count.
// New counters live in Firestore so simultaneous visits cannot overwrite one another.
export async function viewSetting(c: { env: WranglerBindings }, key: string) {
  const value = await db(c).get(VIEWS_PREFIX + key)
  const count = value && /^\d+$/.test(value) ? Number(value) : null
  const legacyViews = Number.isSafeInteger(count) ? count : null
  return { enabled: value === 'on' || legacyViews !== null, legacyViews }
}

export async function setViewSetting(
  c: { env: WranglerBindings },
  key: string,
  enabled: boolean,
  legacyViews?: number | null,
) {
  const previous = await viewSetting(c, key)
  if (previous.enabled !== enabled) {
    if (enabled) await db(c).put(VIEWS_PREFIX + key, String(legacyViews ?? 'on'))
    else await db(c).delete(VIEWS_PREFIX + key)
  }
  return previous
}
