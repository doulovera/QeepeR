'use server'

import { Text } from '@/i18n/provider'

import { redirect } from 'next/navigation'
import { getUserMe } from '@/data/services/get-user-me-service'
import { ApiKeyManager } from '@/components/api-keys/manager'
import { listApiKeys } from '@/data/actions/api-key-actions'

export default async function Page() {
  const user = await getUserMe()

  if (!user) {
    return redirect('/')
  }

  const apiKeys = await listApiKeys()

  return (
    <main className="dotted flex-1">
      <div className="wrap pb-14">
        <h1 className="my-12 text-[clamp(36px,5.45vw,76px)] leading-none tracking-[-0.058em] max-[700px]:my-8">
          <Text id="profile" />
        </h1>
        <ApiKeyManager
          initialKeys={apiKeys.ok ? apiKeys.data : null}
          defaultOpen
        />
      </div>
    </main>
  )
}
