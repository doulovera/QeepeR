'use server'

import { Text } from '@/i18n/provider'

import { redirect } from 'next/navigation'
import { getUserMe } from '@/data/services/get-user-me-service'
import { ApiKeyManager } from '@/components/api-keys/manager'
import { NewQrButton } from '@/components/creator/new-qr-button'
import { Smile } from '@/components/illustrations/smile'
import { listApiKeys } from '@/data/actions/api-key-actions'

export default async function Page() {
  const user = await getUserMe()

  if (!user) {
    return redirect('/')
  }

  const apiKeys = await listApiKeys()
  const name = user.name || user.email

  return (
    <main className="dotted flex-1">
      <div className="wrap">
        <div className="mb-[38px] mt-[54px] flex items-center gap-x-9 max-[930px]:mb-8 max-[930px]:gap-x-6 max-[930px]:mt-[39px] max-[700px]:mb-7 max-[700px]:mt-8 max-[700px]:flex-col max-[700px]:items-stretch max-[700px]:gap-y-[22px]">
          <h1 className="flex shrink-0 items-center gap-[0.29em] text-[clamp(54px,5.45vw,76px)] leading-[0.98] tracking-[-0.058em] max-[700px]:text-[clamp(32px,10.2vw,54px)]">
            <Text id="profile" />
            <Smile
              outline={4.5}
              className="w-[1.05em] shrink-0 rotate-[13deg] [filter:drop-shadow(2px_3px_black)]"
            />
          </h1>
          {name && (
            <div className="ml-auto flex min-w-0 max-w-[460px] rotate-[1.5deg] items-center gap-[17px] rounded-[14px] border-[3px] border-black bg-main py-3.5 pl-4 pr-6 shadow-[5px_5px_0_#000] max-[700px]:ml-0 max-[700px]:max-w-none max-[700px]:rotate-0 max-[700px]:gap-3.5 max-[700px]:rounded-xl max-[700px]:border-[2.5px] max-[700px]:px-3.5 max-[700px]:py-3 max-[700px]:shadow-[4px_4px_0_#000]">
              <span
                aria-hidden="true"
                className="grid size-[58px] shrink-0 -rotate-6 place-items-center rounded-[10px] border-[2.5px] border-black bg-sun font-display text-[32px] font-extrabold leading-none shadow-[3px_3px_0_#000] max-[700px]:size-[46px] max-[700px]:text-[26px]"
              >
                {[...name][0].toUpperCase()}
              </span>
              <div className="min-w-0">
                <p
                  title={name}
                  className="truncate font-display text-[27px] font-extrabold leading-tight tracking-[-0.045em] max-[700px]:text-[21px]"
                >
                  {name}
                </p>
                {user.name && user.email && (
                  <p
                    title={user.email}
                    className="truncate text-[15px] font-semibold tracking-[-0.01em] max-[700px]:text-sm"
                  >
                    {user.email}
                  </p>
                )}
              </div>
            </div>
          )}
          <NewQrButton className="shrink-0" />
        </div>
        <ApiKeyManager
          // Signing in again can switch accounts without leaving the page.
          key={user.uid}
          initialKeys={apiKeys.ok ? apiKeys.data : null}
        />
      </div>
    </main>
  )
}
