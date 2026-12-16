import { createFileRoute } from '@tanstack/react-router'

import { List } from '@/components/qr-list/list'
import { getQrDashboard } from '@/data/functions/qr.functions'
import { Text } from '@/i18n/provider'

export const Route = createFileRoute('/qr')({
  loader: () => getQrDashboard(),
  component: QrPage,
})

function QrPage() {
  const { list, activeLimit } = Route.useLoaderData()

  return (
    <main className="dotted flex-1">
      <div className="wrap">
        {list ? (
          <List list={list} activeLimit={activeLimit} />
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
