import { Logo } from '@/components/shared/logo'
import type { getUserMe } from '@/data/services/get-user-me-service'
import { LoginHeader } from './login'
import { Nav } from './nav'

type Props = {
  user: Awaited<ReturnType<typeof getUserMe>>
}

export function Header({ user }: Props) {
  return (
    <header className="border-b-[3px] border-black bg-white">
      <div className="wrap flex h-[82px] items-center justify-between gap-4 max-[780px]:h-[66px]">
        <Logo className="gap-[11px] text-[37px] max-[780px]:gap-[7px] max-[780px]:text-[28px]" />
        <div className="flex items-center gap-9 font-extrabold max-[930px]:gap-[22px]">
          <Nav isUserLogged={!!user} />
          <LoginHeader name={user ? user.name || user.email : undefined} />
        </div>
      </div>
    </header>
  )
}
