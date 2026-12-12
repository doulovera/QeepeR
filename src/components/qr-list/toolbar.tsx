import { ChevronDown } from '@/components/icons/chevron-down'
import { Grid } from '@/components/icons/grid'
import { Rows } from '@/components/icons/rows'
import { Search } from '@/components/icons/search'
import { Sort } from '@/components/icons/sort'
import { Select } from '@/components/ui/select'
import type { MessageKey } from '@/i18n/messages'
import { useTranslations } from '@/i18n/provider'
import { cn } from '@/lib'

export type StatusFilter = 'all' | 'active' | 'disabled'
export type SortOption = 'status' | 'views' | 'az' | 'za'
export type Layout = 'list' | 'grid'

const FILTERS: StatusFilter[] = ['all', 'active', 'disabled']

const SORTS: { value: SortOption; label: MessageKey }[] = [
  { value: 'status', label: 'sortStatus' },
  { value: 'views', label: 'views' },
  { value: 'az', label: 'sortAz' },
  { value: 'za', label: 'sortZa' },
]

const LAYOUTS: { value: Layout; label: MessageKey; icon: typeof Grid }[] = [
  { value: 'list', label: 'listView', icon: Rows },
  { value: 'grid', label: 'gridView', icon: Grid },
]

const panel =
  'h-[51px] rounded-[10px] font-extrabold tracking-[-0.015em] shadow-[4px_4px_0_#000] max-[700px]:h-11 max-[700px]:rounded-base max-[700px]:text-sm max-[700px]:shadow-[3px_3px_0_#000] max-[380px]:text-[13px]'

const field = cn(
  panel,
  'field-box flex items-center border-[3px] border-black bg-white max-[700px]:border-2',
)

// Not on the fieldset itself: Chrome leaves a light seam between the box and
// the hard shadow of a fieldset.
const group = cn(panel, 'joined p-[3px] max-[700px]:p-0.5')

const segment = (isActive: boolean) =>
  cn(
    'focus-inset grid h-full place-items-center first-of-type:rounded-l-[7px] last-of-type:rounded-r-[7px] max-[700px]:first-of-type:rounded-l-md max-[700px]:last-of-type:rounded-r-md',
    isActive ? 'bg-main' : 'bg-white hover:bg-[#ffec9d]',
  )

type Props = {
  query: string
  onQueryChange: (query: string) => void
  status: StatusFilter
  onStatusChange: (status: StatusFilter) => void
  sort: SortOption | null
  onSortChange: (sort: SortOption | null) => void
  layout: Layout
  onLayoutChange: (layout: Layout) => void
}

export function Toolbar({
  query,
  onQueryChange,
  status,
  onStatusChange,
  sort,
  onSortChange,
  layout,
  onLayoutChange,
}: Props) {
  const t = useTranslations()
  const sortLabel = SORTS.find(({ value }) => value === sort)?.label ?? 'sort'

  return (
    // On phones this wraps to two rows: search and sort, then filters and layout.
    <div className="grid grid-cols-[1fr_auto_auto_auto] gap-[17px] max-[1160px]:gap-[13px] max-[930px]:grid-cols-[1fr_auto_auto] max-[700px]:flex max-[700px]:flex-wrap max-[700px]:gap-x-[9px] max-[700px]:gap-y-3">
      <label
        className={cn(
          field,
          'min-w-0 gap-3 pl-[17px] max-[930px]:col-span-full max-[700px]:flex-[1_1_50%] max-[700px]:gap-[9px] max-[700px]:pl-[11px]',
        )}
      >
        <Search className="size-[1.26em] shrink-0" />
        <input
          type="search"
          aria-label={t('searchByUrl')}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={t('searchByUrl')}
          className="h-full min-w-0 flex-1 rounded-[7px] bg-transparent pr-2.5 font-semibold tracking-[-0.01em] placeholder:text-[#67646e]"
        />
      </label>

      <fieldset className="min-w-0 max-[700px]:order-1 max-[700px]:flex-[1_1_55%]">
        <legend className="sr-only">{t('filterByStatus')}</legend>
        <div className={group}>
          {FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              aria-pressed={status === filter}
              onClick={() => onStatusChange(filter)}
              className={cn(
                segment(status === filter),
                'px-[19px] max-[1160px]:px-3.5 max-[930px]:flex-1 max-[700px]:flex-auto max-[700px]:px-2 max-[380px]:px-[5px]',
              )}
            >
              {t(filter)}
            </button>
          ))}
        </div>
      </fieldset>

      {/* The native select covers the whole control, invisibly. */}
      <div
        className={cn(
          field,
          'relative min-w-[129px] justify-between gap-2.5 px-[13px] max-[700px]:min-w-0 max-[700px]:gap-[5px] max-[700px]:px-2',
        )}
      >
        <Sort className="size-[1.26em] shrink-0" />
        <span aria-hidden="true">{t(sortLabel)}</span>
        <ChevronDown className="size-[17px] shrink-0" />
        <Select
          aria-label={t('sortBy')}
          value={sort ?? ''}
          onChange={(e) => onSortChange((e.target.value as SortOption) || null)}
          className="absolute inset-0 w-full cursor-pointer opacity-0"
        >
          <option value="">{t('sort')}</option>
          {SORTS.map(({ value, label }) => (
            <option key={value} value={value}>
              {t(label)}
            </option>
          ))}
        </Select>
      </div>

      <fieldset className="max-[700px]:order-1">
        <legend className="sr-only">{t('layout')}</legend>
        <div className={group}>
          {LAYOUTS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              aria-label={t(label)}
              title={t(label)}
              aria-pressed={layout === value}
              onClick={() => onLayoutChange(value)}
              className={cn(
                segment(layout === value),
                'w-[50px] max-[700px]:w-[42px] max-[380px]:w-9',
              )}
            >
              <Icon className="size-[1.26em]" />
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
