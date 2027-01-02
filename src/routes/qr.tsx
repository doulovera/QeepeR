import { createFileRoute } from '@tanstack/react-router'

import { List } from '@/components/qr-list/list'
import { parseQrListSearch } from '@/components/qr-list/search'
import { useSession } from '@/components/shared/session-provider'
import { getQrDashboard } from '@/data/functions/qr.functions'
import { Text } from '@/i18n/provider'
import { cn } from '@/lib'

export const Route = createFileRoute('/qr')({
  validateSearch: parseQrListSearch,
  loader: () => getQrDashboard(),
  component: QrPage,
})

function QrPage() {
  const { list, activeLimit } = Route.useLoaderData()
  const search = Route.useSearch()
  const { hasJustSignedIn } = useSession()

  return (
    <main className="dotted flex-1">
      <div className={cn('wrap', hasJustSignedIn && 'arrive')}>
        {list ? (
          <List list={list} activeLimit={activeLimit} search={search} />
        ) : (
          <p
            role="alert"
            className="my-14 rounded-[14px] border-[3px] border-dashed border-black bg-white/80 px-5 py-9 text-center font-semibold"
          >
            <Text id="listError" />
          </p>
        )}
      </div>
    </main>
  )
}
