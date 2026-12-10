import { Text } from '@/i18n/provider'

import { redirect } from 'next/navigation'
import { getUserMe } from '@/data/services/get-user-me-service'
import {
  getActiveQrLimitForUser,
  listDynamicQRsForUser,
} from '@/data/services/dynamic-qr-core'
import { generateQrSync } from '@/utils/generate-qr'
import { getWorkerUrl } from '@/utils/get-worker-url'
import { transformTimestamp } from '@/utils/transform-timestamp'
import { QrDashboard } from '@/components/qr-list/dashboard'

export default async function Page() {
  const user = await getUserMe()

  if (!user) {
    return redirect('/')
  }

  const [rawList, activeLimit] = await Promise.all([
    listDynamicQRsForUser(user.uid).catch(() => null),
    getActiveQrLimitForUser(user.uid).catch(() => null),
  ])

  if (!rawList) {
    return (
      <div>
        <Text id="listError" />
      </div>
    )
  }

  const list = rawList.map((item) => {
    const shortUrl = getWorkerUrl(item.alias)
    return {
      ...item,
      createdAt: transformTimestamp(item.createdAt),
      shortUrl,
      svg: generateQrSync(shortUrl),
    }
  })

  return (
    <main className="min-w-80 w-full flex-1 bg-[#b0f0da] px-4 pb-10">
      <div className="w-full max-w-4xl mx-auto">
        <h1 className="text-4xl font-semibold text-center py-10">
          <Text id="qrList" />
        </h1>
        <QrDashboard
          initialList={list}
          activeLimit={activeLimit}
          isUserLogged={!!user?.uid}
        />
      </div>
    </main>
  )
}
