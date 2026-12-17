export const aliasPattern = /^[a-zA-Z0-9_-]{1,128}$/

export type RedirectMetadata = {
  viewsEnabled: boolean
  version: string
}

/** Validate at both the application and Worker boundaries, including old KV data. */
export function destination(
  value: unknown,
  shortUrl: string,
  { preventChains = false } = {},
): string | null {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) return null
  try {
    const url = new URL(value)
    if (url.username || url.password || url.href.length > 8192) return null
    const short = new URL(shortUrl)
    // The redirect route ignores the query and fragment and decodes the alias.
    if (url.hostname.replace(/\.$/, '') === short.hostname.replace(/\.$/, '')) {
      const path = decodeURIComponent(url.pathname)
      if (path === short.pathname) return null
      // Only reject new chains. Existing printed links must still be restorable.
      if (preventChains && aliasPattern.test(path.slice(1))) return null
    }
    return url.href
  } catch {
    return null
  }
}
