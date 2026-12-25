import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server'
import { SerwistProvider } from '@serwist/turbopack/react'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { BotIdClient } from 'botid/client'
import { NuqsAdapter } from 'nuqs/adapters/next/app'
import { buttonVariants } from '@altshelf/ui/components/button'
import { cn } from '@altshelf/ui/lib/utils'
import { BrokenPictureScript } from '@/components/broken-picture-script'
import { EarlyPressScript } from '@/components/early-press-script'
import { LaunchScreens } from '@/components/launch-screens'
import { DeferredImages } from '@/components/storefront/deferred-images'
import { ThemeProvider } from '@/components/theme-provider'
import { Toaster } from '@/components/toaster'
import { routing } from '@/i18n/routing'
import { siteUrl } from '@/lib/site'
import { TAB_TITLE } from '@/lib/tab-title'
import { QueryProvider } from '@/modules/hub/query-provider'
import { AppUpdate } from '@/modules/shell/app-update'
import { PreferenceScript } from '@/modules/shell/preference-script'
import { SENSITIVE_MODES } from '@/modules/shell/preferences'
import { TellLanguage } from '@/modules/shell/reader-language'
import { StoreNews } from '@/modules/shell/store-news'
import { Get } from '@/modules/storefront/get'
import '../../styles/globals.css'

export const metadata: Metadata = {
  // What completes a page's canonical link, its preview address and its share image. Next guesses this from Vercel's
  // variables when it is missing, and leaves the canonical relative, so a copy elsewhere would vouch for itself.
  metadataBase: new URL(siteUrl('/')),
  title: { default: 'AltShelf', template: TAB_TITLE },
  description: 'Every AltStore source, on one shelf.',
  // `default` keeps the clock readable in both schemes: `black-translucent` draws it white over a light page. Next writes
  // `capable` without `apple-`, which iOS wants for the launch screens: `LaunchScreens` has that one.
  appleWebApp: { capable: true, title: 'AltShelf', statusBarStyle: 'default' }
}

export const viewport: Viewport = {
  // The page's own ground, so the browser's bars continue it: one in light, and in dark the desktop's and then black for
  // everything else, because the first that matches wins. Hex, because the bars are drawn by the browser and not from
  // the stylesheet.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5f5f7' },
    {
      media: '(prefers-color-scheme: dark) and (width >= 1000px) and (hover: hover) and (pointer: fine)',
      color: '#151515'
    },
    { media: '(prefers-color-scheme: dark)', color: '#000000' }
  ],
  viewportFit: 'cover'
}

/**
 * The locales, and only the locales.
 *
 * §7.2 forbids enumerating catalogue entities at build; this enumerates the one or two strings in
 * `routing.locales`, which is what makes the shell prerender per locale and costs a build nothing.
 */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function RootLayout(props: LayoutProps<'/[locale]'>) {
  const params = await props.params
  if (!hasLocale(routing.locales, params.locale)) {
    notFound()
  }
  // Without this the first `useTranslations` opts the page out of static rendering, and every catalogue page
  // becomes dynamic. §18.1.
  setRequestLocale(params.locale)

  // Handed to the provider rather than inherited: the inheritance only works under the `react-server` condition,
  // and the catalogue is small enough that shipping it whole costs less than a second boundary would.
  const messages = await getMessages()
  const nav = await getTranslations('hub')

  return (
    // The defaults are served rather than left for the script to add. `Sensitive` blurs on `data-nsfw=blur` being
    // present, so an absent attribute is unblurred artwork — which is what a reader with JavaScript off would get
    // if this waited. The script narrows a stored preference from here; it never has to establish the safe answer.
    //
    // `suppressHydrationWarning` because that script and next-themes both write to this element before React sees
    // it. It covers this element's own attributes and nothing below it.
    <html lang={params.locale} suppressHydrationWarning className='antialiased' data-nsfw={SENSITIVE_MODES[0]}>
      <head>
        <PreferenceScript />
        <BrokenPictureScript />
        <EarlyPressScript />
        <LaunchScreens />
        {/* Spec §10: the submit action is checked by BotID, and the client half is what makes that check answer.
            The action posts from the directory, where the form is a dialog (2026-09-07). Both spellings of the
            route, because the default locale hides its prefix and every other one shows it.
            Only on Vercel: the client holds every protected request until its challenge script has loaded, and
            that script is served by Vercel's edge — anywhere else it is a 404 and a submission that never leaves
            the page. The server half bypasses itself off Vercel for the same reason (`actions/submit-source.ts`).
            `VERCEL` is a switch, not a secret, and it is set at build, which is when this shell is rendered. */}
        {process.env.VERCEL === '1' ? (
          <BotIdClient
            protect={[
              { path: '/sources', method: 'POST' },
              { path: '/*/sources', method: 'POST' }
            ]}
          />
        ) : null}
      </head>
      <body className='phone:page-edge tablet:page-edge'>
        <NextIntlClientProvider locale={params.locale} messages={messages}>
          {/* First in the document, so a keyboard reader reaches it before the navigation rather than through it. */}
          <a
            data-slot='skip-link'
            href='#main'
            className={cn(
              buttonVariants({ size: 'sm' }),
              'sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-4 focus-visible:left-4 focus-visible:z-50'
            )}
          >
            {nav('skip')}
          </a>
          {/* The browse page is the only interactive surface on the site, and both of these are its state: the
              URL through nuqs, and the results through TanStack Query. They sit here rather than around that page
              alone so that a link into it from anywhere hydrates without remounting a provider. */}
          <NuqsAdapter>
            <QueryProvider>
              <ThemeProvider>
                {/* `KeepPage`, in the chrome, does what `cacheOnNavigation` would, once per page rather than per letter of a search. The
                    banner says when the network is back, so nothing reloads under a reader. */}
                <SerwistProvider
                  swUrl='/serwist/sw.js'
                  disable={process.env.NODE_ENV !== 'production'}
                  cacheOnNavigation={false}
                  reloadOnOnline={false}
                >
                  {/* One flow for every Get there is, whichever row it is on (redesign §7.1). */}
                  <Get loadsWhenIdle>{props.children}</Get>
                </SerwistProvider>
                <StoreNews />
                <TellLanguage />
                <AppUpdate revision={process.env.ALTSHELF_REVISION ?? ''} />
                <DeferredImages />
                <Toaster label={nav('notifications')} closeLabel={nav('close')} />
              </ThemeProvider>
            </QueryProvider>
          </NuqsAdapter>
          {/* §16's second acceptance is a p95 measured on production, and §7.10's budgets are measured on real
              visits rather than on a laboratory run. Neither number exists without these two. */}
          <Analytics />
          <SpeedInsights />
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
