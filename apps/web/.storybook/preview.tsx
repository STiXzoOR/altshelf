import { AppRouterContext, type AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { NextIntlClientProvider } from 'next-intl'
import { withThemeByClassName } from '@storybook/addon-themes'
import type { Preview } from '@storybook/nextjs-vite'
import { NuqsTestingAdapter } from 'nuqs/adapters/testing'
import { configure } from 'storybook/test'
import { FORMATS } from '../i18n/formats.ts'
import { routing } from '../i18n/routing.ts'
import messages from '../messages/en-GB.json' with { type: 'json' }
import { QueryProvider } from '../modules/hub/query-provider.tsx'
import { Get } from '../modules/storefront/get.tsx'
// The app's stylesheet rather than the package's: it names every source the stories render, and it is what the
// app itself loads, so a story is painted with exactly the utilities a page is.
import '../styles/globals.css'

/**
 * As long as the unit tests wait, and for their reason: a sheet's code is loaded when it is first opened, and stays hidden
 * until then. The second that a query waits by default is not enough for that in a full run.
 */
configure({ asyncUtilTimeout: 4000 })

/**
 * The router the framework would have mounted. The store menu asks it for the page again after writing the cookie
 * (ADR 0043), and `useRouter` throws without one; every method is a no-op, as in the unit tests' render helper.
 */
const router: AppRouterInstance = {
  back: () => {},
  forward: () => {},
  refresh: () => {},
  push: () => {},
  replace: () => {},
  prefetch: () => {},
  bfcacheId: 'storybook'
}

const preview: Preview = {
  parameters: {
    layout: 'centered',
    a11y: {
      test: 'error',
      // `color-contrast` is reviewed rather than failed, as Lighthouse reports it as a warning (spec §7.10): the App
      // Store's secondary words on a tint are white at .56, and the tint pair (ADR 0040) darkens a tint only until
      // *white* reaches AA, so no opacity below one can pass on every tint by construction. The panel still lists
      // every such element under "needs review"; every other rule is an error.
      config: { rules: [{ id: 'color-contrast', reviewOnFail: true }] }
    },
    // The three interfaces of `docs/patterns/storefront-review.md`, so a reviewer looks at every story at the
    // sizes it actually renders at rather than at whatever the canvas happened to be.
    viewport: {
      options: {
        phone: { name: 'Phone (390)', styles: { width: '390px', height: '844px' } },
        tablet: { name: 'Tablet (834)', styles: { width: '834px', height: '1194px' } },
        desktop: { name: 'Desktop (1440)', styles: { width: '1440px', height: '900px' } }
      }
    }
  },
  decorators: [
    withThemeByClassName({ themes: { light: '', dark: 'dark' }, defaultTheme: 'light' }),
    // The page's one Get flow, which the root layout mounts and every Get in a story opens.
    (Story) => (
      <QueryProvider>
        <Get>
          <Story />
        </Get>
      </QueryProvider>
    ),
    // A component takes its words as props, but the locale-aware `Link` reads the current locale from context and
    // every storefront component renders one. Without this a story renders an error rather than a card.
    (Story) => (
      <NextIntlClientProvider locale={routing.defaultLocale} messages={messages} formats={FORMATS} timeZone='UTC'>
        <Story />
      </NextIntlClientProvider>
    ),
    // The islands whose state is the address (§7.4) read it through nuqs, which needs an adapter above them; the
    // testing adapter gives a story an address of its own, as the unit tests' render helper does.
    (Story) => (
      <NuqsTestingAdapter>
        <Story />
      </NuqsTestingAdapter>
    ),
    (Story) => (
      <AppRouterContext.Provider value={router}>
        {/* A page always has a path; a story is on the home, as the unit tests' render helper is. */}
        <PathnameContext.Provider value='/'>
          <Story />
        </PathnameContext.Provider>
      </AppRouterContext.Provider>
    )
  ]
}

export default preview
