/** Drops the scheme, which only adds noise when showing or sorting links. */
export const displayUrl = (url: string) =>
  url.replace(/^[a-z][a-z\d+.-]*:\/\//i, '')
