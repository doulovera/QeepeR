import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google'
import './globals.css'
import { Header } from '@/components/landing/header'
import { SessionProvider } from '@/components/shared/session-provider'
import { getUserMe } from '@/data/services/get-user-me-service'
import { LocaleProvider } from '@/i18n/provider'
import { getLocale } from '@/i18n/server'
import { messages } from '@/i18n/messages'

const dmSans = DM_Sans({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--font-dm-sans',
})

const bricolage = Bricolage_Grotesque({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--font-bricolage',
})

export const viewport: Viewport = {
  themeColor: '#ffffff',
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale()
  return {
    title: 'QeepeR - QR Code Keeper',
    description: messages[locale].description,
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [locale, user] = await Promise.all([getLocale(), getUserMe()])

  return (
    <html lang={locale} className={`${dmSans.variable} ${bricolage.variable}`}>
      {/* The body stays white: iOS Safari tints its toolbar from the body background. */}
      <body className="flex min-h-dvh flex-col bg-white text-black">
        <LocaleProvider initialLocale={locale}>
          <SessionProvider initialSignedIn={!!user}>
            <Header user={user} />
            <div className="flex flex-1 flex-col bg-background">{children}</div>
          </SessionProvider>
        </LocaleProvider>
      </body>
    </html>
  )
}
