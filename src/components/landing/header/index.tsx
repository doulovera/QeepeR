import { Logo } from '@/components/shared/logo'
import type { SessionUser } from '@/data/services/session-service'
import { Greeting } from './greeting'
import { LoginHeader } from './login'
import { Nav } from './nav'

type Props = {
  user: SessionUser | null
}

export function Header({ user }: Props) {
  const name = user ? user.name || user.email : undefined

  return (
    <header className="border-b-[3px] border-black bg-white">
      <div className="wrap flex h-[82px] items-center justify-between gap-4 max-[780px]:h-[66px]">
        <Logo className="gap-[11px] text-[37px] max-[780px]:gap-[7px] max-[780px]:text-[28px]" />
        <div className="flex items-center gap-9 font-extrabold max-[930px]:gap-[22px]">
          <Nav isUserLogged={!!user} />
          <div className="relative flex">
            <LoginHeader name={name} />
            <Greeting name={name} />
          </div>
        </div>
      </div>
    </header>
  )
}
