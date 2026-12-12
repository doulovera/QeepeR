'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import type { MessageKey } from '@/i18n/messages'
import { useTranslations } from '@/i18n/provider'

type NavLink = { href: string; label: MessageKey }

const GUEST_LINKS: NavLink[] = [
  { href: '/#features', label: 'dynamicQrs' },
  { href: '/#faq', label: 'faq' },
]

// Also listed in the account menu, where small screens can reach them.
export const USER_LINKS: NavLink[] = [
  { href: '/', label: 'generator' },
  { href: '/qr', label: 'myQrCodes' },
]

export function Nav({ isUserLogged }: { isUserLogged: boolean }) {
  const t = useTranslations()
  const pathname = usePathname()

  return (
    <nav
      aria-label={t('mainNav')}
      className="flex items-center gap-9 max-[930px]:gap-[22px] max-[700px]:hidden"
    >
      {(isUserLogged ? USER_LINKS : GUEST_LINKS).map(({ href, label }) => {
        const isCurrent = pathname === href
        return (
          <Link
            key={href}
            href={href}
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
