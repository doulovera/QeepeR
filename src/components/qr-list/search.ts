import type { Layout, SortOption, StatusFilter } from './toolbar'

/** The toolbar state kept in the URL. Defaults are left out of it. */
export type QrListSearch = {
  q?: string
  status?: Exclude<StatusFilter, 'all'>
  sort?: SortOption
  view?: Exclude<Layout, 'list'>
}

const oneOf = <T extends string>(options: T[], value: unknown) =>
  options.find((option) => option === value)

/** Drops anything the toolbar can't show, since anyone can edit the URL. */
export function parseQrListSearch(
  search: Record<string, unknown>,
): QrListSearch {
  // The router parses `?q=123` and `?q=true` as JSON.
  const isText = ['string', 'number', 'boolean'].includes(typeof search.q)
  return {
    q: (isText && String(search.q)) || undefined,
    status: oneOf(['active', 'disabled'], search.status),
    sort: oneOf(['status', 'views', 'az', 'za'], search.sort),
    view: oneOf(['grid'], search.view),
  }
}
