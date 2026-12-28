import { useRouter } from '@tanstack/react-router'
import {
  startTransition,
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from 'react'
import { flushSync } from 'react-dom'

import { CreatorDialog } from '@/components/creator/creator-dialog'
import { Plus } from '@/components/icons/plus'
import { Smile } from '@/components/illustrations/smile'
import { Button } from '@/components/ui/button'
import type { ClientIQRS } from '@/data/models/IQRs'
import type { MessageKey } from '@/i18n/messages'
import { useTranslations } from '@/i18n/provider'
import { cn } from '@/lib'
import { displayUrl } from '@/utils/display-url'
import { CopyDialog } from './dialogs/copy-dialog'
import { ManageDialog } from './dialogs/manage-dialog'
import { PreviewDialog } from './dialogs/preview-dialog'
import { UrlDialog } from './dialogs/url-dialog'
import { Item, type ItemAction } from './item'
import type { QrListSearch } from './search'
import { type SortOption, Toolbar } from './toolbar'
import { Usage } from './usage'

const byUrl = (a: ClientIQRS, b: ClientIQRS) =>
  displayUrl(a.destinationUrl).localeCompare(displayUrl(b.destinationUrl))

const newestFirst = (a: ClientIQRS, b: ClientIQRS) =>
  (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)

const compare: Record<SortOption, (a: ClientIQRS, b: ClientIQRS) => number> = {
  status: (a, b) => Number(a.disabled) - Number(b.disabled),
  views: (a, b) => (b.views ?? -1) - (a.views ?? -1),
  az: byUrl,
  za: (a, b) => byUrl(b, a),
}

type OpenDialog =
  | { action: 'create' }
  | { action: Exclude<ItemAction, 'download'>; alias: string }

type Props = {
  list: ClientIQRS[]
  // null means unlimited
  activeLimit: number | null
  search: QrListSearch
}

export function List({ list, activeLimit, search }: Props) {
  const t = useTranslations()
  const router = useRouter()
  const resultsRef = useRef<HTMLElement>(null)
  // The URL updates too late for a controlled input, so show changes right away.
  const [
    { q: query = '', status = 'all', sort = null, view: layout = 'list' },
    showSearch,
  ] = useOptimistic(search, (current, changes: QrListSearch) => ({
    ...current,
    ...changes,
  }))
  const [dialog, setDialog] = useState<OpenDialog | null>(null)
  const [toast, setToast] = useState<{ message: MessageKey } | null>(null)
  const [isRefreshing, startRefresh] = useTransition()

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(id)
  }, [toast])

  const normalizedQuery = query.trim().toLowerCase()
  const items = list
    .filter((item) => {
      if (status === 'active' && item.disabled) return false
      if (status === 'disabled' && !item.disabled) return false
      return (
        item.destinationUrl.toLowerCase().includes(normalizedQuery) ||
        item.alias.toLowerCase().includes(normalizedQuery)
      )
    })
    .sort(newestFirst)
  if (sort) items.sort(compare[sort])

  // Each code keeps its paper color however the list is sorted or filtered.
  const papers = new Map(
    [...list]
      .sort((a, b) => newestFirst(b, a))
      .map((item, i) => [item.alias, i]),
  )

  const activeCount = list.filter((item) => !item.disabled).length
  const reachedLimit =
    activeLimit !== null && activeCount >= activeLimit ? activeLimit : null

  const updateSearch = (changes: QrListSearch) =>
    startTransition(async () => {
      showSearch(changes)
      await router.navigate({
        // Not '/qr', to stay put if a code finishes creating after leaving.
        to: '.',
        search: (current) => ({ ...current, ...changes }),
        replace: true,
        resetScroll: false,
      })
    })

  const clearFilters = () =>
    updateSearch({ q: undefined, status: undefined, sort: undefined })

  const refresh = () => startRefresh(() => router.invalidate())

  /** Closes the dialog after a successful change and reloads the list. */
  const handleDone = (message: MessageKey) => {
    // Flushed so the dialog has already given focus back to its opener.
    flushSync(() => setDialog(null))
    // The opener goes away with a deleted code, so move focus somewhere stable.
    if (message === 'toastDeleted') resultsRef.current?.focus()
    setToast({ message })
    refresh()
  }

  const handleCreate = () => {
    setDialog({ action: 'create' })
    // Codes can also change through MCP, so recheck before turning users away.
    if (reachedLimit !== null) refresh()
  }

  const handleCopy = async (item: ClientIQRS) => {
    try {
      await navigator.clipboard.writeText(item.shortUrl)
      setToast({ message: 'linkCopied' })
    } catch {
      setDialog({ action: 'copy', alias: item.alias })
    }
  }

  const renderDialog = () => {
    if (!dialog) return null
    const onClose = () => setDialog(null)
    if (dialog.action === 'create') {
      return (
        <CreatorDialog
          reachedLimit={reachedLimit}
          onClose={onClose}
          // So the new code is in sight.
          onCreated={clearFilters}
        />
      )
    }

    const item = list.find(({ alias }) => alias === dialog.alias)
    if (!item) return null
    switch (dialog.action) {
      case 'edit':
        return <UrlDialog item={item} onClose={onClose} onDone={handleDone} />
      case 'manage':
        return (
          <ManageDialog
            item={item}
            reachedLimit={reachedLimit}
            onClose={onClose}
            onDone={handleDone}
          />
        )
      case 'preview':
        return <PreviewDialog item={item} onClose={onClose} />
      case 'copy':
        return <CopyDialog url={item.shortUrl} onClose={onClose} />
    }
  }

  return (
    <>
      <div className="mb-[34px] mt-[54px] grid grid-cols-[1fr_auto] items-center gap-4 max-[930px]:mb-7 max-[930px]:mt-[39px] max-[700px]:mb-5 max-[700px]:mt-8 max-[700px]:gap-x-2 max-[700px]:gap-y-[15px]">
        <h1 className="flex items-center gap-[0.29em] text-[clamp(54px,5.45vw,76px)] leading-[0.98] tracking-[-0.058em] max-[700px]:col-span-2 max-[700px]:text-[clamp(32px,10.2vw,54px)]">
          {t('myQrCodes')}
          <Smile
            outline={4.5}
            className="w-[1.05em] shrink-0 rotate-[13deg] [filter:drop-shadow(2px_3px_black)]"
          />
        </h1>
        <Button
          variant="cta"
          size="xl"
          onClick={handleCreate}
          className="col-start-2 row-span-2 max-[700px]:row-span-1 max-[700px]:row-start-2"
        >
          <Plus />
          {t('newQr')}
        </Button>
        <Usage active={activeCount} limit={activeLimit} />
      </div>

      <Toolbar
        query={query}
        onQueryChange={(value) => updateSearch({ q: value || undefined })}
        status={status}
        onStatusChange={(value) =>
          updateSearch({ status: value === 'all' ? undefined : value })
        }
        sort={sort}
        onSortChange={(value) => updateSearch({ sort: value ?? undefined })}
        layout={layout}
        onLayoutChange={(value) =>
          updateSearch({ view: value === 'list' ? undefined : value })
        }
      />

      <section
        ref={resultsRef}
        tabIndex={-1}
        aria-label={t('savedCodes')}
        aria-busy={isRefreshing}
        className={cn(
          'mb-14 mt-[31px] grid focus:outline-none max-[700px]:mb-10 max-[700px]:mt-[23px] max-[700px]:gap-4',
          layout === 'list'
            ? 'gap-[18px]'
            : 'grid-cols-3 gap-[23px] max-[1160px]:grid-cols-2 max-[700px]:grid-cols-1',
        )}
      >
        {items.map((item) => (
          <Item
            key={item.alias}
            item={item}
            layout={layout}
            paper={papers.get(item.alias) ?? 0}
            onAction={(action) =>
              action === 'copy'
                ? handleCopy(item)
                : setDialog({ action, alias: item.alias })
            }
          />
        ))}
        {items.length === 0 && (
          <p className="col-span-full rounded-[14px] border-[3px] border-dashed border-black bg-white/80 px-5 py-9 text-center font-semibold">
            {list.length === 0 ? (
              t('noCodes')
            ) : (
              <>
                {t('noResults')}{' '}
                <button
                  type="button"
                  onClick={clearFilters}
                  className="ml-1.5 font-extrabold underline"
                >
                  {t('clearFilters')}
                </button>
              </>
            )}
          </p>
        )}
      </section>

      {renderDialog()}

      {/* Always mounted so screen readers announce each message. */}
      <output className="pointer-events-none fixed inset-x-0 bottom-[22px] z-10 flex justify-center px-5">
        {toast && (
          <span className="rounded-[10px] bg-black px-[18px] py-3 text-center text-[15px] font-semibold text-white">
            {t(toast.message)}
          </span>
        )}
      </output>
    </>
  )
}
