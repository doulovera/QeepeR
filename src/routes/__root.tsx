import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { Header } from '@/components/landing/header'
import { SessionProvider } from '@/components/shared/session-provider'
import { getSession } from '@/data/functions/session.functions'
import { messages } from '@/i18n/messages'
import { LocaleProvider } from '@/i18n/provider'
import stylesUrl from '@/styles.css?url'

export const Route = createRootRoute({
  loader: () => getSession(),
  staleTime: Number.POSITIVE_INFINITY,
  head: ({ loaderData }) => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#ffffff' },
      { title: 'QeepeR - QR Code Keeper' },
      {
        name: 'description',
        content: messages[loaderData?.locale ?? 'en'].description,
      },
    ],
    links: [
      { rel: 'stylesheet', href: stylesUrl },
      { rel: 'icon', href: '/favicon.ico' },
    ],
  }),
  shellComponent: RootDocument,
  component: Outlet,
})

function RootDocument({ children }: { children: ReactNode }) {
  const { locale, user } = Route.useLoaderData()

  return (
    <html lang={locale}>
      <head>
        <HeadContent />
      </head>
      <body className="flex min-h-dvh flex-col bg-white text-black">
        <LocaleProvider initialLocale={locale}>
          <SessionProvider isSignedIn={!!user}>
            <Header user={user} />
            <div className="flex flex-1 flex-col bg-background">{children}</div>
          </SessionProvider>
        </LocaleProvider>
        <Scripts />
      </body>
    </html>
  )
}
