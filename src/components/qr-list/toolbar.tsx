import { ChevronDown } from '@/components/icons/chevron-down'
import { Grid } from '@/components/icons/grid'
import { Rows } from '@/components/icons/rows'
import { Search } from '@/components/icons/search'
import { Sort } from '@/components/icons/sort'
import { Segmented } from '@/components/ui/segmented'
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
  'h-[51px] shadow-[4px_4px_0_#000] max-[700px]:h-11 max-[700px]:text-sm max-[700px]:shadow-[3px_3px_0_#000] max-[380px]:text-[13px]'

const field = cn(
  panel,
  'field-box flex items-center rounded-[10px] border-[3px] border-black bg-white font-extrabold tracking-[-0.015em] max-[700px]:rounded-base max-[700px]:border-2',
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

      <Segmented
        compact
        legend={t('filterByStatus')}
        options={FILTERS.map((value) => ({ value, content: t(value) }))}
        value={status}
        onChange={onStatusChange}
        className="min-w-0 max-[700px]:order-1 max-[700px]:flex-[1_1_55%]"
        boxClassName={panel}
        segmentClassName="px-[19px] max-[1160px]:px-3.5 max-[930px]:flex-1 max-[700px]:flex-auto max-[700px]:px-2 max-[380px]:px-[5px]"
      />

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

      <Segmented
        compact
        legend={t('layout')}
        options={LAYOUTS.map(({ value, label, icon: Icon }) => ({
          value,
          label: t(label),
          content: <Icon className="size-[1.26em]" />,
        }))}
        value={layout}
        onChange={onLayoutChange}
        className="max-[700px]:order-1"
        boxClassName={panel}
        segmentClassName="w-[50px] max-[700px]:w-[42px] max-[380px]:w-9"
      />
    </div>
  )
}
