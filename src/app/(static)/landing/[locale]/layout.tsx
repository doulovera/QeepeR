import type { Metadata, Viewport } from 'next'
import '../../../globals.css'
import { satoshiFont } from '../../../font'
import { HeaderView } from '@/components/landing/header'
import { LocaleProvider } from '@/i18n/provider'
import { type Locale, messages } from '@/i18n/messages'

export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams(): Array<{ locale: Locale }> {
  return [{ locale: 'en' }, { locale: 'es' }]
}

export const viewport: Viewport = {
  themeColor: '#ffffff',
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale: raw } = await params
  const locale: Locale = raw === 'es' ? 'es' : 'en'
  return {
    title: 'QeepeR - QR Code Keeper',
    description: messages[locale].description,
  }
}

export default async function StaticLandingLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode
  params: Promise<{ locale: string }>
}>) {
  const { locale: raw } = await params
  const locale: Locale = raw === 'es' ? 'es' : 'en'

  return (
    <html lang={locale} className={satoshiFont.className}>
      {/* The body stays white: iOS Safari tints its toolbar from the body background. */}
      <body className="flex min-h-dvh flex-col bg-white text-black">
        <LocaleProvider initialLocale={locale}>
          <HeaderView isLoggedIn={false} />
          <div className="flex flex-1 flex-col bg-background">{children}</div>
        </LocaleProvider>
      </body>
    </html>
  )
}
