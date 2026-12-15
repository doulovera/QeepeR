/** Links without a scheme get https://. Returns null when still not a web link. */
export const toWebUrl = (value: string) => {
  const trimmed = value.trim()
  const url = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`
  try {
    const { protocol, hostname } = new URL(url)
    // Chrome escapes spaces in the host, where other engines reject the URL.
    const isWeb = /^https?:$/.test(protocol) && !hostname.includes('%')
    return isWeb && hostname ? url : null
  } catch {
    return null
  }
}
