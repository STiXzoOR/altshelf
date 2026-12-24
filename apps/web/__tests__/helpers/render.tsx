import * as React from 'react'
import { renderToString } from 'react-dom/server'
import { AppRouterContext, type AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { ImageConfigContext } from 'next/dist/shared/lib/image-config-context.shared-runtime'
import { NextIntlClientProvider } from 'next-intl'
import { act, render as renderWithoutProviders, type RenderOptions, type RenderResult } from '@testing-library/react'
import { NuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing'
import { IMAGE_PATTERNS } from '../../lib/image-hosts.ts'
import { QueryProvider } from '../../modules/hub/query-provider.tsx'
import { Get } from '../../modules/storefront/get.tsx'
import { type DeviceClass, paintAs } from './device-class.ts'
import { formats, locale, messages, timeZone } from './intl.ts'

/**
 * `render`, with the providers a page would have supplied.
 *
 * `next/image` refuses a host that is not in the image config and throws rather than degrading, so a component
 * test has to be given the same allowlist `next.config.ts` uses or every icon fails for a reason that has nothing
 * to do with the component. The framework normally injects it as `process.env.__NEXT_IMAGE_OPTS`, which Vitest
 * cannot reproduce — a `define` on a `process.env.*` key is set as an actual environment variable, and an object
 * assigned there becomes the string `"[object Object]"`, which is truthy and breaks the component from the inside.
 *
 * The context is the seam the framework itself falls back to, so this is the honest substitute rather than a mock.
 * Only `render` lives here; `screen` and the rest come from `@testing-library/react` as usual, because a module
 * that re-exports a library wholesale is a barrel by another name.
 *
 * `NextIntlClientProvider` is the second: a module that reads `useTranslations` has no provider of its own, and in
 * a page it is the root layout that supplies one. It carries the real catalogue and the real formats, so a test
 * that renders a missing key still fails.
 */
const IMAGE_CONFIG = {
  deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
  imageSizes: [32, 48, 64, 96, 128, 256, 384],
  path: '/_next/image',
  loader: 'default' as const,
  loaderFile: '',
  domains: [],
  disableStaticImages: false,
  minimumCacheTTL: 14400,
  formats: ['image/webp' as const],
  dangerouslyAllowSVG: false,
  contentSecurityPolicy: "script-src 'none'; frame-src 'none'; sandbox;",
  contentDispositionType: 'attachment' as const,
  qualities: [75],
  unoptimized: false,
  localPatterns: undefined,
  maximumDiskCacheSize: 0,
  maximumRedirects: 3,
  maximumResponseBody: 50_000_000,
  dangerouslyAllowLocalIP: false,
  customCacheHandler: false,
  remotePatterns: IMAGE_PATTERNS.map((hostname) => ({
    protocol: 'https' as const,
    hostname,
    port: '',
    pathname: '/**',
    search: ''
  }))
}

interface ProvidersProps {
  children: React.ReactNode
}

/**
 * The address the URL-state hooks read.
 *
 * A page test renders a component the framework would have handed a URL; without one, `useQueryStates` reads an
 * empty address and an island keyed on `?q=delta` looks up a different query from the one the page prefetched.
 */
let searchParams = ''

/**
 * The path the framework would have handed the page. The footer's locale row links to the same page in each
 * language through `usePathname`, which reads this context and throws on the `null` a bare render leaves; the
 * home is the honest substitute for a component test, the same way the image config above is.
 */
const HOME = '/'
let pathname = HOME

/** Told of every write to the address, with the options it was written under, for a test of how a page navigates. */
let onUrlUpdate: OnUrlUpdateFunction | undefined

/**
 * The router the framework would have mounted. The store menu asks it for the page again after writing the cookie
 * (ADR 0043), and `useRouter` throws without one; every method is a no-op a test can spy on.
 */
const router: AppRouterInstance = {
  back: () => {},
  forward: () => {},
  refresh: () => {},
  push: () => {},
  replace: () => {},
  prefetch: () => {},
  bfcacheId: 'test'
}

function Providers(props: ProvidersProps) {
  return (
    <AppRouterContext.Provider value={router}>
      <PathnameContext.Provider value={pathname}>
        <ImageConfigContext.Provider value={IMAGE_CONFIG}>
          <NextIntlClientProvider locale={locale} messages={messages} formats={formats} timeZone={timeZone}>
            {/* `hasMemory`: an update to the address persists, as it does in a browser, so two islands bound to the
              same key agree after one of them writes it. Without it the adapter forgets the write on the next sync. */}
            <NuqsTestingAdapter
              searchParams={searchParams}
              hasMemory
              {...(onUrlUpdate === undefined ? {} : { onUrlUpdate })}
            >
              <QueryProvider>
                {/* The page's one Get flow, which every Get on it opens. */}
                <Get>{props.children}</Get>
              </QueryProvider>
            </NuqsTestingAdapter>
          </NextIntlClientProvider>
        </ImageConfigContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}

interface AltshelfRenderOptions extends RenderOptions {
  /** The query string the page was reached on, for the components whose state is the URL. */
  searchParams?: string
  /** The path the page was reached on, for the components that behave differently on one route. Home by default. */
  pathname?: string
  /** Told of every write to the address and the options it was written under: whether it was shallow, above all. */
  onUrlUpdate?: OnUrlUpdateFunction
  /** The device whose chrome is on screen. A desktop by default. */
  device?: DeviceClass
}

export function render(ui: React.ReactNode, options?: AltshelfRenderOptions): RenderResult {
  searchParams = options?.searchParams ?? ''
  pathname = options?.pathname ?? HOME
  onUrlUpdate = options?.onUrlUpdate
  paintAs(options?.device ?? 'desktop')
  return renderWithoutProviders(ui, { wrapper: Providers, ...options })
}

/**
 * `render`, for a page whose content streams in behind `Suspense`.
 *
 * A page is a static shell with an async component under a boundary (§7.2). In a test that component suspends
 * inside the synchronous `act` that `render` wraps, and React 19 — in an act environment — parks the retry on the
 * act queue and warns that the call was not awaited; a front with enough reads never appears. Rendering inside an
 * awaited async `act` lets React flush the retry, so a `findBy*` afterwards is a wait for jsdom rather than a
 * wait for nothing.
 */
export async function renderPage(ui: React.ReactNode, options?: AltshelfRenderOptions): Promise<RenderResult> {
  let view: RenderResult | undefined
  await act(async () => {
    view = render(ui, options)
  })
  if (view === undefined) {
    throw new Error('render produced no result')
  }
  return view
}

/** The markup the server sends, for a test of what becomes of it: `render` with `hydrate` takes it over. */
export const renderOnServer = (ui: React.ReactNode): string => renderToString(<Providers>{ui}</Providers>)
