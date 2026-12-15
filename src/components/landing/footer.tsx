import { Logo } from '@/components/shared/logo'
import { Text } from '@/i18n/provider'

export function Footer() {
  return (
    <footer className="border-t-[3px] border-black bg-white">
      <div className="wrap flex flex-wrap items-center justify-between gap-3.5 py-[30px] font-extrabold max-[780px]:text-sm">
        <Logo className="gap-[11px] text-[26px] max-[780px]:gap-[7px]" />
        <a
          href="#generator"
          className="hover:underline hover:underline-offset-4"
        >
          <Text id="backToGenerator" /> <span aria-hidden="true">↑</span>
        </a>
      </div>
    </footer>
  )
}
