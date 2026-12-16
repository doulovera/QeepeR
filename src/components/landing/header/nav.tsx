import { Link, useLocation } from '@tanstack/react-router'

import type { MessageKey } from '@/i18n/messages'
import { useTranslations } from '@/i18n/provider'

type NavLink = { to: '/' | '/qr'; hash?: string; label: MessageKey }

const GUEST_LINKS: NavLink[] = [
  { to: '/', hash: 'features', label: 'dynamicQrs' },
  { to: '/', hash: 'faq', label: 'faq' },
]

export const USER_LINKS: NavLink[] = [
  { to: '/', label: 'generator' },
  { to: '/qr', label: 'myQrCodes' },
]

export function Nav({ isUserLogged }: { isUserLogged: boolean }) {
  const t = useTranslations()
  const pathname = useLocation({ select: (location) => location.pathname })

  return (
    <nav
      aria-label={t('mainNav')}
      className="flex items-center gap-9 max-[930px]:gap-[22px] max-[700px]:hidden"
    >
      {(isUserLogged ? USER_LINKS : GUEST_LINKS).map(({ to, hash, label }) => {
        const isCurrent = !hash && pathname === to
        return (
          <Link
            key={`${to}#${hash ?? ''}`}
            to={to}
            hash={hash}
            aria-current={isCurrent ? 'page' : undefined}
            className={
              isCurrent
                ? 'relative after:absolute after:inset-x-[-3%] after:bottom-[-5px] after:h-1 after:-rotate-2 after:rounded-[50%] after:bg-[#8053f6]'
                : 'hover:underline hover:underline-offset-[5px]'
            }
          >
            {t(label)}
          </Link>
        )
      })}
    </nav>
  )
}
