import { Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'

import { ChevronDown } from '@/components/icons/chevron-down'
import { ExternalLink } from '@/components/icons/external-link'
import { LogOut } from '@/components/icons/log-out'
import { LoadingDots } from '@/components/shared/loading-dots'
import { useSession } from '@/components/shared/session-provider'
import { Button } from '@/components/ui/button'
import { useTranslations } from '@/i18n/provider'
import { cn } from '@/lib'
import { USER_LINKS } from './nav'

type Props = {
  name?: string
}

const menuItem =
  'focus-inset flex w-full items-center gap-2 whitespace-nowrap bg-white px-4 py-3 text-left text-[15px] hover:bg-tint'

function AccountMenu({ name }: { name: string }) {
  const t = useTranslations()
  const { logOut, hasJustSignedIn } = useSession()
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isOpen) return

    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setIsOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setIsOpen(false)
      buttonRef.current?.focus()
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen])

  const handleLogOut = () => {
    setIsOpen(false)
    logOut()
  }

  return (
    <div
      ref={containerRef}
      className="relative"
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) {
          setIsOpen(false)
        }
      }}
    >
      <Button
        ref={buttonRef}
        size="md"
        title={t('accountMenu')}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          hasJustSignedIn && 'animate-pop motion-reduce:animate-none',
        )}
      >
        <span className="max-w-32 truncate max-[380px]:max-w-[74px]">
          {name.split(' ')[0]}
        </span>
        <ChevronDown
          className={cn(
            'size-5 transition-transform motion-reduce:transition-none',
            isOpen && 'rotate-180',
          )}
        />
      </Button>

      {isOpen && (
        <div className="absolute right-0 top-full z-20 mt-3 joined min-w-44 flex-col rounded-[10px] p-[3px] shadow-[5px_5px_0_#000]">
          {USER_LINKS.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setIsOpen(false)}
              className={cn(
                menuItem,
                'first:rounded-t-[7px] min-[701px]:hidden',
              )}
            >
              {t(label)}
            </Link>
          ))}
          <Link
            to="/profile"
            onClick={() => setIsOpen(false)}
            className={cn(menuItem, 'min-[701px]:rounded-t-[7px]')}
          >
            {t('profile')}
          </Link>
          <button
            type="button"
            onClick={handleLogOut}
            className={cn(menuItem, 'rounded-b-[7px]')}
          >
            <LogOut className="size-5 shrink-0" />
            {t('logout')}
          </button>
        </div>
      )}
    </div>
  )
}

export function LoginHeader({ name }: Props) {
  const t = useTranslations()
  const navigate = useNavigate()
  const { signIn, hasDraftRef } = useSession()
  const attemptRef = useRef(0)
  const [isSigningIn, setIsSigningIn] = useState(false)

  const handleLogIn = async () => {
    // Trying again replaces the popup, so the last attempt ends the loading.
    const attempt = ++attemptRef.current
    setIsSigningIn(true)
    const result = await signIn()
    if (attempt === attemptRef.current) setIsSigningIn(false)
    if (result !== 'ok' || hasDraftRef.current) return
    navigate({ to: '/qr' })
  }

  if (name) return <AccountMenu name={name} />

  return (
    <Button size="md" aria-busy={isSigningIn} onClick={handleLogIn}>
      {t('login')}
      {isSigningIn ? (
        // As wide as the icon, so the header doesn't shift.
        <LoadingDots className="w-[1.26em] justify-center *:shrink-0" />
      ) : (
        <ExternalLink />
      )}
    </Button>
  )
}
