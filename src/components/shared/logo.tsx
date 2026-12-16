import { Link } from '@tanstack/react-router'

import { LogoMark } from '@/components/illustrations/logo-mark'
import { cn } from '@/lib'

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn(
        'flex items-center font-display font-extrabold leading-none tracking-[-0.065em]',
        className,
      )}
    >
      <LogoMark className="size-[1em]" />
      QeepeR
    </Link>
  )
}
