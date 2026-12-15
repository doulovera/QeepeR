'use server'

import { Text } from '@/i18n/provider'

import { redirect } from 'next/navigation'
import { getUserMe } from '@/data/services/get-user-me-service'
import {
  getActiveQrLimit,
  listDynamicQRs,
} from '@/data/actions/dynamic-code-actions'
import { List } from '@/components/qr-list/list'

export default async function Page() {
  const user = await getUserMe()

  if (!user) {
    return redirect('/')
  }

  const [list, activeLimit] = await Promise.all([
    listDynamicQRs(),
    getActiveQrLimit(),
  ])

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
