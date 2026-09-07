import { configure } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { clearCookies, nextHeaders } from './helpers/cookies.ts'
import { serverIntl } from './helpers/intl.ts'
import { stubSecrets } from './helpers/secrets.ts'

/**
 * How long a `findBy*` waits. A page that streams its whole front — the feature cards, five shelves of columns, the
 * chart cards with their tooltips, the news, the numbers — takes jsdom two to three seconds to lay out, and
 * Testing Library's one-second default was written for a component, not a page. Four seconds is generous for the
 * slowest page and costs a passing test nothing, since the query resolves the moment the element appears.
 */
configure({ asyncUtilTimeout: 4000 })

/**
 * The environment `env.ts` validates at import, before any test file can import it.
 *
 * A setup file runs first, which is the only order that works: the check is at module scope, so a test that merely
 * renders a page would otherwise fail on a missing secret rather than on anything it meant to assert.
 */
stubSecrets()

/**
 * `next-intl/server`, which only exists under the `react-server` condition.
 *
 * Vitest resolves the package's default entry, which is a stub that throws "not supported in Client Components"
 * the moment a page calls `setRequestLocale` or `getTranslations`. The substitute is built from the real
 * catalogue and the real formats — see `__tests__/helpers/intl.ts` — so it is the request scope that is faked and
 * not the translation.
 */
vi.mock('next-intl/server', () => serverIntl())

/**
 * `next/headers`, whose `cookies()` needs a request scope a rendered page has not got.
 *
 * The store is the one cookie a page reads (ADR 0043). The jar in `__tests__/helpers/cookies.ts` is what a test
 * puts a store in, and it is emptied after every test so one page's store never reaches the next.
 */
vi.mock('next/headers', () => nextHeaders())

afterEach(() => {
  clearCookies()
})

/**
 * What jsdom does not implement and a component legitimately depends on.
 *
 * `ResizeObserver` is the only entry so far. jsdom ships none, and a component that measures its own box — the
 * prose clamp, which must know whether the text actually overflows before offering a "more" control — throws on
 * mount without it. The stub observes nothing; tests that care about a measurement set the geometry themselves.
 */
class NoopResizeObserver implements ResizeObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

globalThis.ResizeObserver ??= NoopResizeObserver
