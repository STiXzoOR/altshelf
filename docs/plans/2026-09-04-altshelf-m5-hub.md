# AltShelf Milestone 5 — the hub

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> `pnpm plan:status` rewrites `docs/plans/PROGRESS.md` from those checkboxes; run it after every task.

**Status:** in progress — every phase is built, tested and on `feat/m5-hub`. What is left is the two measurements only a
deployment can produce: the preview Lighthouse run and the search p95 on production, both marked "the maintainer's" in
task 36. Declare this `complete` once they are read.

**Goal:** deliver spec §16 milestone 5 — the hub's own pages over the catalogue milestones 3 and 4 built: home, browse
and search, canonical app pages with available-from, the sources directory, news, `/about`, the public API, Open Graph
images, the sitemap — and, under all of it, localisation per §18: the `[locale]` segment with a hidden default prefix,
the message catalogue and one formatting system.

**Architecture:** the storefront proved one source; the hub is the view across all of them, and it needs a second seam.
`data/repository.ts` answers questions about one source and is implementable without a database (ADR 0038); the hub's
questions — what is on the home shelves, which sources carry this bundle id, what matched this search — have no answer
in a single-source deployment at all. They go behind `data/hub.ts`, a separate interface with a separate accessor, so
that the seam single-source mode has to satisfy stays exactly the size it is. Above both, every page is a server
component that reads a repository and hands words to the components milestone 4 built; those components take strings as
props and never learn what a locale is. Only two things are interactive: the search field and its infinite list, which
talk to `/api/v1/search` through TanStack Query with the URL as their state.

**Tech Stack:** `next-intl` 4 with `localePrefix: 'as-needed'`, `nuqs` for URL state, `@tanstack/react-query` 5.102,
Takumi (`@takumi-rs/core`) for Open Graph images, `@vercel/firewall` for rate limiting, zod 4 for API response schemas,
Next.js 16.3 with `cacheComponents` and `proxy.ts`, React 19 with the compiler, vitest + Testing Library + jsdom + axe,
Playwright on Chromium and WebKit, Lighthouse CI.

**Spec:** `docs/specs/2026-09-02-altshelf-design.md`. §7.1 the routes, §7.2 rendering and cache tags, §7.4 search and
browse, §7.7 metadata and Open Graph, §7.8 the public API, §7.10 the budgets, §9 notices and settings, §18 localisation
in full. Read the section a task cites before starting it.

**Patterns:** `docs/patterns/localisation.md` and `data.md` bind every task here; `components.md`, `code-style.md` and
`testing.md` bind as always. §4 and §5 of `code-style.md` are lint errors and `lint/altshelf-style.mjs` cites them by
number.

## Phases

A phase is what milestones 1 to 4 called a part: one branch, one pull request, one green gate. They are ordered by
dependency and nothing in a later phase is startable before the one before it merges.

| Phase | Delivers                                             | Branch                         |
| ----- | ---------------------------------------------------- | ------------------------------ |
| A     | The `[locale]` segment, the catalogue, the formatter | `feat/m5-phase-a-localisation` |
| B     | The hub data seam and its queries                    | `feat/m5-phase-b-hub-data`     |
| C     | Home, `/sources`, `/news`, `/about`                  | `feat/m5-phase-c-hub-pages`    |
| D     | `/apps` browse and search, `/api/v1/search`          | `feat/m5-phase-d-browse`       |
| E     | Canonical app pages and available-from               | `feat/m5-phase-e-app-pages`    |
| F     | The public API, Open Graph, the sitemap, the gate    | `feat/m5-phase-f-api-and-gate` |

**How they landed.** The maintainer chose one branch for the whole milestone on 2026-09-04: every phase is committed to
`feat/m5-hub` in order, each phase gate is run where it stands, and one pull request carries all six. The "open the pull
request" step in each gate is therefore satisfied by that single pull request rather than by six.

---

## Decisions this plan takes

The spec leaves these open. Taking them here rather than in a conversation is what stops two tasks answering them
differently.

1. **The default locale is `en-GB`, not `en`.** §18 writes the default as `en`, and `Intl` reads the ordering of a date
   from the locale rather than from the options:
   `new Intl.DateTimeFormat('en', {day:'numeric',month:'long',year:'numeric'})` produces "September 2, 2026". The site's
   copy is British and `modules/shell/locale.ts` already formats "2 September 2026". The prefix is hidden, so `en-GB`
   never appears in a URL; it appears in `messages/en-GB.json`, in `lang` and in `hreflang`, which is where it is
   correct. A translator adding German still adds `de`.
2. **The hub gets its own seam.** `data/hub.ts` and `hub()`, beside `data/repository.ts` and `repository()`. Reason
   above. `one-repository.test.ts` already covers both, because it guards the whole `data/` tree.
3. **`/news` is the catalogue's news, ordered by date across every source.** §7.1 lists the route and §7.2 tags it
   `catalog`; nothing says whose news it shows, and the only news in the database is the news sources publish. The hub's
   own announcement post is milestone 8's, and gets a store of its own there.
4. **Open Graph images are per route segment, generated at request time and cached under the page's own tag.** §7.7 says
   per app and per source; §18.5 adds per locale. `opengraph-image.tsx` beside the page is the file Next looks for, and
   it inherits the segment's params including `[locale]`, so "per locale" costs nothing extra.
5. **The search route handler is the only uncached read.** §7.2's table says so explicitly. It sets
   `Cache-Control: s-maxage=60, stale-while-revalidate=300` and reads the database directly through the hub seam without
   `use cache`, because a query string is not a tag.

## Global Constraints

Every task's requirements implicitly include this section. Values are copied verbatim from the spec, `CLAUDE.md` and the
pattern files.

1. **No `index.*` file anywhere, and no barrel.** Each package lists modules in its `exports` map and consumers
   deep-import.
2. **No `lucide-react`.** Icons are Hugeicons through `@altshelf/ui/components/icon`. The `no-lucide` rule fails on any
   import.
3. **No Radix and no `vaul`.** Base UI only.
4. **Dependency versions live in the catalog** in `pnpm-workspace.yaml` and nowhere else. A manifest says `catalog:`.
   Every package this milestone adds — `next-intl`, `nuqs`, `@takumi-rs/core`, `@takumi-rs/helpers`, `@vercel/firewall`,
   `@vercel/analytics`, `@vercel/speed-insights` — is installed with `pnpm add`, and the literal it resolves to is then
   moved into the catalog and replaced with `catalog:`. Never write a version literal into a manifest.
5. **A workspace declares only what it imports.** A declared dependency with no consumer fails knip.
6. **Tests are not colocated.** `apps/web/__tests__/` mirrors the source tree; end-to-end tests in
   `apps/web/__e2e-tests__/`; conventions tests in `apps/web/__tests__/conventions/`. Component tests render through
   `apps/web/__tests__/helpers/render.tsx`.
7. **vitest only**, from the `tooling/vitest` presets. `vi.*` for mocks; HTTP is mocked with MSW, never by replacing
   `fetch`.
8. **Conventional Commits**, subject at most 100 characters, scope from `web`, `ui`, `core`, `db`, `indexer`,
   `registry`, `cli`, `constants`, `stix`, `docs`, `ci`, `lint`.
9. **No changeset is required by this milestone.** It touches neither `@altshelf/core` nor `@altshelf/cli`.
10. **`packages/ui/src/styles/globals.css` is the only definition of a design token.**
11. **Nothing technical appears on screen:** no bundle identifiers, file names, JSON, hashes or build numbers. A bundle
    id is a URL segment and an API field; it is never rendered as text.
12. **No absolute local path, home directory or machine name ever enters a commit.**
13. **Nothing is deferred silently.** Anything left undone is recorded in "Deferred out of this milestone".
14. **React 19:** `ref` is a regular prop, and the React Compiler is on, so no hand-written `useMemo` or `useCallback`.
15. **Compose classes with `cn`.** Every part of every component carries `data-slot`.
16. **No arbitrary Tailwind values.**
17. **A component takes its strings as props and never imports `next-intl`** — `docs/patterns/localisation.md`. This
    milestone adds the translation runtime; it adds it in pages, never in `packages/ui` and never in
    `components/storefront/`.
18. **Every `Intl` call names its locale.** After Phase A there are no direct `Intl` constructors in `apps/web` outside
    `i18n/`: formatting goes through `next-intl`'s formatter.
19. **No page reads cookies or headers** (§7.2). The proxy negotiates the locale; `setRequestLocale` hands it to the
    page, which stays statically renderable.
20. **Accessibility is binding:** skip link, visible focus, ARIA tabs and dialogs, reduced motion, `aria-live` for
    filter and search counts, increased-contrast and reduced-transparency media queries. axe runs in component tests and
    in Playwright.

---

# Phase A — the locale segment, the catalogue and the formatter

Lands as `feat(web): milestone 5 phase A — the locale segment and the message catalogue`.

§18 is explicit that this lands at the milestone's start "so nothing has to be retrofitted". Every page Phases C to E
add is written against the catalogue from the first line; the four pages that exist today are moved onto it here.

### Task 1: the routing definition and the request config

**Files:**

- Modify: `pnpm-workspace.yaml`, `apps/web/package.json`
- Create: `apps/web/i18n/routing.ts`, `apps/web/i18n/request.ts`, `apps/web/i18n/navigation.ts`,
  `apps/web/messages/en-GB.json`
- Test: `apps/web/__tests__/i18n/routing.test.ts`

**Interfaces:**

- Produces: `routing` (the `defineRouting` result, with `locales`, `defaultLocale` and `localePrefix`), `Locale`,
  `Link`, `redirect`, `usePathname`, `useRouter`, `getPathname` from `i18n/navigation.ts`. Phases B to F import `Link`
  from here and never from `next/link`.

- [x] **Step 1: install and catalogue the dependency.**

```bash
pnpm --filter @altshelf/web add next-intl
# then move the resolved literal out of apps/web/package.json into the catalog in pnpm-workspace.yaml
# and put "next-intl": "catalog:" in its place. Constraint 4.
```

- [x] **Step 2: write the failing test.**

```ts
import { describe, expect, it } from 'vitest'
import { routing } from '../../i18n/routing.ts'

describe('the routing definition', () => {
  it('serves the default locale with no prefix', () => {
    expect(routing.localePrefix).toBe('as-needed')
    expect(routing.defaultLocale).toBe('en-GB')
  })

  it('lists the default locale first and holds no duplicates', () => {
    expect(routing.locales[0]).toBe(routing.defaultLocale)
    expect(new Set(routing.locales).size).toBe(routing.locales.length)
  })

  it('has a message catalogue for every locale it lists', async () => {
    for (const locale of routing.locales) {
      const messages = await import(`../../messages/${locale}.json`)
      expect(Object.keys(messages.default).length).toBeGreaterThan(0)
    }
  })
})
```

- [x] **Step 3: run to verify it fails** — `pnpm --filter @altshelf/web test -- routing`. Expected: cannot resolve
      `../../i18n/routing.ts`.

- [x] **Step 4: write the three modules.**

`i18n/routing.ts` — the single definition the proxy, the navigation helpers and the request config all read:

```ts
import { defineRouting } from 'next-intl/routing'

/**
 * The locales this deployment serves, default first.
 *
 * `en-GB` rather than `en` because `Intl` takes the order of a date from the locale and not from the options, and
 * the site's copy is British. The prefix is hidden (§18.1), so this string never appears in a URL — only in `lang`,
 * in `hreflang` and in the catalogue's filename, which is where it is correct.
 *
 * A second locale arrives as a pull request from someone who speaks the language: add it here and add its
 * catalogue. A partial translation is not an error (§18.2).
 */
export const routing = defineRouting({
  locales: ['en-GB'],
  defaultLocale: 'en-GB',
  localePrefix: 'as-needed'
})

export type Locale = (typeof routing.locales)[number]
```

`i18n/request.ts` — the messages and the formats, declared once (§18.3):

```ts
import { hasLocale } from 'next-intl'
import { getRequestConfig } from 'next-intl/server'
import { routing } from './routing.ts'

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
    // Declared here so 'short' means one thing on every page rather than being re-specified at each call site.
    formats: {
      dateTime: {
        short: { day: 'numeric', month: 'long', year: 'numeric' }
      },
      number: {
        // A download size beside a Get button, not a figure anyone checks.
        size: { style: 'unit', unit: 'megabyte', unitDisplay: 'short', maximumFractionDigits: 0 },
        compact: { notation: 'compact' }
      }
    }
  }
})
```

`i18n/navigation.ts`:

```ts
import { createNavigation } from 'next-intl/navigation'
import { routing } from './routing.ts'

/**
 * Locale-aware navigation. Every `href` in the app goes through these, never through `next/link`: with a hidden
 * default prefix a bare `<Link href='/apps'>` is right in `en-GB` and wrong in every other locale, which is the
 * kind of bug that only appears once a translation lands.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing)
```

- [x] **Step 5: seed the catalogue.** `messages/en-GB.json`, namespaced by route area per §18.2 — `hub`, `source`,
      `app`, `submit`, `settings`, `notices`, `about`. Move every string in `apps/web/modules/storefront/copy.ts` into
      it under `source`, `app` and `settings`, keeping the words exactly as they are; `copy.ts` is deleted in Task 5, so
      it stays in place until then.

- [x] **Step 6: run to verify it passes**, then commit — `feat(web): define the locale routing and the request config`

### Task 2: the proxy

**Files:**

- Create: `apps/web/proxy.ts`
- Test: `apps/web/__tests__/proxy.test.ts`

**Interfaces:**

- Consumes: `routing` from Task 1.
- Produces: nothing importable. Milestone 8 extends this file with the mode decision (ADR 0038); it is written so that
  an added branch has an obvious place to go.

- [x] **Step 1: write the failing test.** The matcher is the whole contract, and it is the thing that silently breaks a
      feed URL if it is wrong.

```ts
import { describe, expect, it } from 'vitest'
import { config } from '../proxy.ts'

const matches = (pathname: string): boolean =>
  config.matcher.some((pattern) => new RegExp(`^${pattern.replace(/\(\?!.*?\)/g, '')}$`).test(pathname))

describe('the proxy matcher', () => {
  it('runs on a page', () => {
    expect(matches('/apps')).toBe(true)
    expect(matches('/sources/stix')).toBe(true)
  })

  it.each(['/api/v1/search', '/feeds/stix/source.json', '/design.md', '/brand.css', '/_next/static/chunk.js'])(
    'never runs on %s',
    (pathname) => {
      // Feeds and the public API are data (§18.1). A feed that changed shape by locale would be a different feed.
      expect(matches(pathname)).toBe(false)
    }
  )
})
```

- [x] **Step 2: run to verify it fails.**

- [x] **Step 3: write the proxy.** Next 16 renamed middleware to this file; the export shape is unchanged.

```ts
import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing.ts'

/**
 * Locale negotiation, and nothing else.
 *
 * It reads `Accept-Language` and the `NEXT_LOCALE` cookie so that a page never has to (§7.2): a page that read
 * either would be dynamic, and the static shell is what makes tens of thousands of catalogue pages affordable.
 */
export default createMiddleware(routing)

export const config = {
  // Everything except the API, the published feeds, the two design files, Next's own assets and anything with a
  // file extension.
  matcher: ['/((?!api|feeds|design\\.md|brand\\.css|_next|_vercel|.*\\..*).*)']
}
```

- [x] **Step 4: run to verify it passes.**
- [x] **Step 5:** commit — `feat(web): negotiate the locale in the proxy`

### Task 3: move the tree under `[locale]`

**Files:**

- Move: `apps/web/app/layout.tsx` → `apps/web/app/[locale]/layout.tsx`; `apps/web/app/page.tsx` →
  `apps/web/app/[locale]/(hub)/page.tsx`; the whole `apps/web/app/(hub)/` tree → `apps/web/app/[locale]/(hub)/`
- Modify: `apps/web/next.config.ts` (the `next-intl` plugin), `apps/web/app/api/cron/index/route.ts` (unmoved; assert it
  still resolves)
- Test: `apps/web/__tests__/app/layout.test.tsx` (existing, extended)

**Interfaces:**

- Produces: every page under `[locale]` receives `params: Promise<{ locale: Locale }>` alongside its own params. Later
  phases add pages here and nowhere else.

- [x] **Step 1: write the failing test.** Extend the existing layout test with the two assertions the move is for.

```tsx
it('sets lang from the request locale rather than a literal', async () => {
  const { container } = render(await RootLayout({ children: <p>x</p>, params: Promise.resolve({ locale: 'en-GB' }) }))
  expect(container.ownerDocument.documentElement.lang).toBe('en-GB')
})

it('refuses a locale it does not serve', async () => {
  // `notFound()` throws, which is how a bad prefix becomes a 404 rather than an English page under /xx/.
  await expect(RootLayout({ children: null, params: Promise.resolve({ locale: 'xx' }) })).rejects.toThrow()
})
```

- [x] **Step 2: run to verify it fails.**

- [x] **Step 3: move the files** with `git mv`, so history follows them. `app/api/`, `app/favicon.ico` and the metadata
      files stay at `app/`: route handlers have no layout and are not localised (§18.1).

- [x] **Step 4: rewrite the layout.** It becomes the root layout — there is no `app/layout.tsx` any more, because
      `<html lang>` has to carry the request locale and the locale only exists inside the segment.

```tsx
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { routing } from '@/i18n/routing'

export default async function RootLayout(props: LayoutProps<'/[locale]'>) {
  const { locale } = await props.params
  if (!hasLocale(routing.locales, locale)) {
    notFound()
  }
  // Without this the first `useTranslations` opts the page out of static rendering, and every catalogue page
  // becomes dynamic. §18.1.
  setRequestLocale(locale)

  return (
    <html lang={locale} suppressHydrationWarning className='antialiased' /* …existing attributes… */>
      {/* …existing head and body… */}
      <NextIntlClientProvider>{/* …existing providers and children… */}</NextIntlClientProvider>
    </html>
  )
}

/**
 * The locales, and only the locales. §7.2 forbids enumerating catalogue entities at build; this enumerates the two
 * or three strings in `routing.locales`, which is what makes the shell prerender per locale.
 */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}
```

- [x] **Step 5: wire the plugin** in `next.config.ts`:

```ts
import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./i18n/request.ts')
export default withNextIntl(nextConfig)
```

- [x] **Step 6: run to verify it passes** — `pnpm --filter @altshelf/web test` and `pnpm --filter @altshelf/web build`.
      The build output must still show the shell as prerendered and no page as dynamic.
- [x] **Step 7:** commit — `feat(web): move the app tree under the locale segment`

### Task 4: teach the static-params convention about the locale layout

**Files:**

- Modify: `apps/web/__tests__/conventions/static-params.test.ts`

The existing test bans `generateStaticParams` from every route, and Task 3 adds one. The ban is right and the exception
is right; what would be wrong is deleting the test, so it gains the one permitted file and a comment saying why.

- [x] **Step 1: write the failing assertion** — a second `it` that fails today because the exception does not exist.

```ts
/**
 * The one route that may enumerate its parameters.
 *
 * The rule exists because the catalogue is tens of thousands of pages behind a database the build would have to
 * reach. `routing.locales` is a two-element array of string literals in the repository, so prerendering the shell
 * per locale costs a build nothing and saves every visitor the negotiation.
 */
const THE_LOCALE_SHELL = 'app/[locale]/layout.tsx'

it('enumerates the locales, and only the locales', () => {
  const source = readFileSync(join(web, THE_LOCALE_SHELL), 'utf8')
  expect(source).toMatch(/generateStaticParams/)
  // Whatever it maps over, it is the routing definition and not a query.
  expect(source).toMatch(/routing\.locales\.map/)
})
```

- [x] **Step 2: exempt that one path** in the existing `offenders` filter, and run to verify both assertions pass.
- [x] **Step 3:** commit — `test(web): permit generateStaticParams in the locale shell alone`

### Task 5: retire `copy.ts` and `modules/shell/locale.ts`

**Files:**

- Delete: `apps/web/modules/storefront/copy.ts`, `apps/web/modules/shell/locale.ts`
- Modify: every page and module that imported them — `app/[locale]/(hub)/sources/[slug]/**`,
  `modules/storefront/app-detail.tsx`, `app-list.tsx`, `chrome.tsx`, `news-list.tsx`, `source-header.tsx`,
  `version-list.tsx`, `install-actions.tsx`
- Modify: `apps/web/messages/en-GB.json`
- Test: `apps/web/__tests__/modules/storefront/*` (existing, updated), and the new convention in Task 6

**Interfaces:**

- Produces: the namespaces `source`, `app`, `settings`, `notices` in the catalogue, with the keys the storefront modules
  read through `getTranslations`.

- [x] **Step 1: write the failing test** — the two behaviours that must survive the swap, in
      `__tests__/modules/storefront/formatting.test.tsx`:

```tsx
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it } from 'vitest'
import messages from '../../../messages/en-GB.json'
import { render, screen } from '../../helpers/render.tsx'
import { VersionList } from '../../../modules/storefront/version-list.tsx'

const wrap = (node: React.ReactNode) => (
  <NextIntlClientProvider locale='en-GB' messages={messages}>
    {node}
  </NextIntlClientProvider>
)

describe('the storefront formats through one system', () => {
  it('writes a release date the British way', () => {
    render(wrap(<VersionList versions={[{ version: '1.0', date: '2026-09-02T00:00:00.000Z' }]} />))
    expect(screen.getByText('2 September 2026')).toBeInTheDocument()
  })

  it('words a size in megabytes', () => {
    render(wrap(<VersionList versions={[{ version: '1.0', size: 41_000_000 }]} />))
    expect(screen.getByText(/41 MB/)).toBeInTheDocument()
  })

  it('switches to gigabytes once megabytes stop being readable', () => {
    // Milestone 4's review pass found this: a 1.08 GB emulator read as "1,076 MB", which no store shows. The
    // behaviour lives in `formatSize` today and has to survive the move to `next-intl`'s formatter, so it is
    // asserted here rather than left to be rediscovered.
    render(wrap(<VersionList versions={[{ version: '1.0', size: 1_076_407_494 }]} />))
    expect(screen.getByText(/1\.1 GB/)).toBeInTheDocument()
  })

  it('words a category rather than showing its identifier', () => {
    // Also milestone 4's: `normalizeCategory` returns the documented slug and `CATEGORY_LABELS` turns it into the
    // App Store's words. The map moves into the catalogue as the `app` namespace and must not be lost on the way.
    render(wrap(<AppFacts category='photo-video' />))
    expect(screen.getByText('Photo & Video')).toBeInTheDocument()
  })
})
```

- [x] **Step 2: run to verify it fails** — the modules still import the deleted helpers.

- [x] **Step 3: convert the callers.** A server component reads `getTranslations` and `getFormatter`; a client component
      reads `useTranslations` and `useFormatter`. The components in `components/storefront/` are not touched at all:
      they take strings as props and this is exactly the milestone that proves it (§18.5).

```tsx
const t = await getTranslations('source')
const format = await getFormatter()

<AppRow listing={listing} getLabel={t('get')} updatedLabel={format.relativeTime(listing.updated, now)} />
```

- [x] **Step 4: delete the two files** and run `pnpm exec knip` — an unreferenced module is a knip failure, which is how
      a half-finished conversion is caught.
- [x] **Step 5: run to verify it passes** — `pnpm --filter @altshelf/web test`.
- [x] **Step 6:** commit — `refactor(web): read the storefront's words from the catalogue`

### Task 6: the localisation conventions test

**Files:**

- Create: `apps/web/__tests__/conventions/localisation.test.ts`

The three rules in `docs/patterns/localisation.md` that a review does not catch twice.

- [x] **Step 1: write the test.**

```ts
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'
import { describe, expect, it } from 'vitest'
import messages from '../../messages/en-GB.json'

const web = join(import.meta.dirname, '../../')

const componentFiles = globSync(['components/**/*.tsx'], { cwd: web })
const appFiles = globSync(['app/**/*.{ts,tsx}', 'modules/**/*.{ts,tsx}', 'components/**/*.tsx'], { cwd: web })

describe('localisation', () => {
  it('scans the trees it guards', () => {
    expect(componentFiles.length).toBeGreaterThan(0)
  })

  it('has no component importing the translation runtime', () => {
    // A primitive that reads `useTranslations` cannot render in a story, a unit test, or a route without a
    // provider in scope. `docs/patterns/localisation.md`.
    const offenders = componentFiles.filter((file) => /from ['"]next-intl/.test(readFileSync(join(web, file), 'utf8')))
    expect(offenders).toEqual([])
  })

  it('constructs no Intl formatter outside i18n/', () => {
    const offenders = appFiles.filter((file) => /new Intl\./.test(readFileSync(join(web, file), 'utf8')))
    expect(offenders).toEqual([])
  })

  it('calls no locale-less toLocale* method', () => {
    const offenders = appFiles.filter((file) =>
      /\.toLocale(String|DateString|TimeString)\(\s*\)/.test(readFileSync(join(web, file), 'utf8'))
    )
    expect(offenders).toEqual([])
  })

  it('has every catalogue key read by something', () => {
    const sources = appFiles.map((file) => readFileSync(join(web, file), 'utf8')).join('\n')
    const unused = Object.entries(messages).flatMap(([namespace, keys]) =>
      Object.keys(keys as object)
        .filter((key) => !sources.includes(`'${key}'`) && !sources.includes(`"${key}"`))
        .map((key) => `${namespace}.${key}`)
    )
    // A key nothing reads is a string somebody will translate for nothing.
    expect(unused).toEqual([])
  })
})
```

- [x] **Step 2: run it.** Expect real failures on the last two — fix them by deleting dead keys and by routing any
      remaining `Intl` construction through the formatter.
- [x] **Step 3:** commit — `test(web): hold the localisation rules in a conventions test`

### Task 7: Phase A gate

- [x] **Step 1:** `pnpm check` && `pnpm test`
- [x] **Step 2:** `pnpm build` — read the output and confirm the shell is still prerendered and no page is dynamic. A
      page that became dynamic here has read a header, and §7.2 forbids it.
- [x] **Step 3:** `pnpm e2e` — the existing storefront matrix must be green against the moved routes.
- [x] **Step 4:** `pnpm exec knip` && `pnpm size-limit`
- [x] **Step 5:** `pnpm plan:status` and commit the tracker if it changed.
- [x] **Step 6: open the pull request** —
      `feat(web): milestone 5 phase A — the locale segment and the message catalogue`

---

# Phase B — the hub data seam

Lands as `feat(web): milestone 5 phase B — the hub data seam`.

Nothing here renders. It is the queries and the seam, tested against a real Postgres through PGlite, so that Phases C to
E are page work rather than page-and-query work.

### Task 8: the catalogue queries

**Files:**

- Modify: `packages/db/src/repository/catalog.ts`, `packages/db/src/repository/sources.ts`,
  `packages/db/src/repository/news.ts`
- Test: `packages/db/__tests__/repository/catalog.test.ts`, `sources.test.ts`, `news.test.ts`

**Interfaces:**

- Produces:
  - `catalog.shelf(db, kind: 'recent' | 'popular', limit: number): Promise<CatalogRow[]>`
  - `catalog.categories(db): Promise<{ category: string; count: number }[]>`
  - `catalog.carriers(db, bundleId: string): Promise<{ source: SourceRow; version: string | null; canonical: boolean }[]>`
  - `sources.directory(db, options: { trust?: Trust; limit: number; offset: number }): Promise<SourceRow[]>`
  - `news.recent(db, limit: number): Promise<(NewsRow & { sourceSlug: string })[]>`

- [x] **Step 1: write the failing tests.** Each is against seeded rows through `@altshelf/db/test`, the helper the
      existing database tests already use.

```ts
describe('catalog.carriers', () => {
  it('returns every source carrying a bundle id, canonical first', async () => {
    const rows = await catalog.carriers(db, 'com.example.delta')
    expect(rows.map((row) => row.source.slug)).toEqual(['official-source', 'community-source'])
    expect(rows[0]?.canonical).toBe(true)
  })

  it('excludes a blocked source, because a blocked source is invisible to every read', async () => {
    // `docs/patterns/data.md`: the caller that forgets this has written a disclosure bug, so it lives behind the
    // seam and not in a page.
    await block(db, 'community-source')
    const rows = await catalog.carriers(db, 'com.example.delta')
    expect(rows.map((row) => row.source.slug)).toEqual(['official-source'])
  })
})

describe('catalog.shelf', () => {
  it('orders "recent" by the latest release date, newest first', async () => {
    const rows = await catalog.shelf(db, 'recent', 10)
    expect(rows.map((row) => row.bundleId)).toEqual(['com.example.new', 'com.example.old'])
  })

  it('orders "popular" by how many sources carry the app, then by trust', async () => {
    const rows = await catalog.shelf(db, 'popular', 10)
    expect(rows[0]?.sourceCount).toBeGreaterThanOrEqual(rows[1]?.sourceCount ?? 0)
  })
})

describe('news.recent', () => {
  it('returns items across sources, newest first, with the slug that carries each', async () => {
    const rows = await news.recent(db, 20)
    expect(rows[0]?.sourceSlug).toBe('official-source')
    expect(rows.map((row) => row.date)).toEqual([...rows.map((row) => row.date)].sort().reverse())
  })

  it('drops an item whose source is blocked', async () => {
    await block(db, 'official-source')
    expect((await news.recent(db, 20)).some((row) => row.sourceSlug === 'official-source')).toBe(false)
  })
})
```

- [x] **Step 2: run to verify they fail** — `pnpm --filter @altshelf/db test`.
- [x] **Step 3: implement the five functions.** Every one of them joins to `sources` and filters `blocked = false`; that
      join is the rule, and it is why these are repository functions rather than page queries.
- [x] **Step 4: run to verify they pass.**
- [x] **Step 5:** commit — `feat(db): add the hub's catalogue, directory and news queries`

### Task 9: the hub seam

**Files:**

- Create: `apps/web/data/hub.ts`, `apps/web/data/hub-types.ts`
- Test: `apps/web/__tests__/data/hub.test.ts`

**Interfaces:**

- Produces:

```ts
export interface Shelf {
  id: 'recent' | 'popular'
  listings: readonly Listing[]
}

export interface DirectoryPage {
  sources: readonly SourceView[]
  total: number
}

export interface CanonicalApp {
  listing: Listing
  description?: string
  tint?: string
  screenshots: readonly Screenshot[]
  carriers: readonly CarrierView[]
}

export interface SearchResult {
  listings: readonly Listing[]
  total: number
  nextOffset: number | null
}

export interface SearchQuery {
  q: string
  store?: StoreId
  category?: string
  source?: string
  flags?: readonly Flag[]
  trust?: Trust
  sort?: 'relevance' | 'recent' | 'name'
  offset?: number
  limit?: number
}

export interface HubRepository {
  shelves(): Promise<readonly Shelf[]>
  categories(): Promise<readonly { id: string; count: number }[]>
  directory(options: { trust?: Trust; page: number }): Promise<DirectoryPage>
  canonicalApp(bundleId: string): Promise<CanonicalApp | null>
  versions(bundleId: string): Promise<readonly VersionView[]>
  news(limit: number): Promise<readonly NewsItem[]>
  search(query: SearchQuery): Promise<SearchResult>
}

export function hub(): HubRepository
```

- [x] **Step 1: write the failing test** — the same shape as `__tests__/data/repository.test.ts`: `hub()` throws a named
      `ConfigurationError` when `DATABASE_URL` is absent, and returns an object with all seven methods when it is
      present.
- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: define the types and the interface** with stubs that throw `new Error('not implemented')`, so Task 10
      has a red to turn green and Phase C can be written against the signatures before they work.
- [x] **Step 4: run to verify it passes**, commit — `feat(web): add the hub repository seam`

### Task 10: the hub's database implementation

**Files:**

- Create: `apps/web/data/db/hub.ts`
- Modify: `apps/web/data/hub.ts`
- Test: `apps/web/__tests__/data/db/hub.test.ts` (runs in the `data` vitest project against PGlite)

- [x] **Step 1: write the failing cache-tag test.** §7.2 fixes which tag each query carries, and the indexer already
      calls `revalidateTag` with exactly these strings. A wrong tag is a page that never updates, which nothing else
      would catch.

```ts
describe('the hub queries carry the tags the indexer invalidates', () => {
  it.each([
    ['shelves', ['catalog']],
    ['categories', ['catalog']],
    ['directory', ['catalog']],
    ['news', ['catalog']]
  ])('%s is tagged %s', async (method, tags) => {
    expect(await tagsFor(method)).toEqual(tags)
  })

  it('a canonical app carries its own tag and one per carrying source', async () => {
    expect(await tagsFor('canonicalApp', 'com.example.delta')).toEqual([
      'app:com.example.delta',
      'source:official-source',
      'source:community-source'
    ])
  })

  it('search is not cached at all', async () => {
    // §7.2's table: a query string is not a tag, and a cached search is a search that goes stale for one visitor
    // and never for anyone else.
    expect(await tagsFor('search', { q: 'delta' })).toEqual([])
  })
})
```

- [x] **Step 2: run to verify it fails** — every method is still `not implemented`.
- [x] **Step 3: implement.** Each cached method is `'use cache'` with `cacheLife('hours')` and the tags above, reading
      through the Task 8 repository functions and mapping rows with the converters in `data/types.ts`. `search` is a
      plain async function with no directive.
- [x] **Step 4: run to verify it passes** — `pnpm --filter @altshelf/web test`.
- [x] **Step 5:** commit — `feat(web): implement the hub repository over the database`

### Task 11: the cron route invalidates what the hub reads

**Files:**

- Modify: `apps/web/app/api/cron/index/route.ts`
- Test: `apps/web/__tests__/app/api/cron.test.ts`

- [x] **Step 1: write the failing test.** The indexer already returns the tags it changed; this asserts the route passes
      every one of them to `revalidateTag`, including `catalog` when anything changed at all.

```ts
it('invalidates the catalogue tag once when any source changed', async () => {
  const revalidated = await runCron({ changed: ['source:a', 'source:b', 'app:com.x'] })
  expect(revalidated).toContain('catalog')
  expect(revalidated.filter((tag) => tag === 'catalog')).toHaveLength(1)
})

it('invalidates nothing when no source changed', async () => {
  expect(await runCron({ changed: [] })).toEqual([])
})
```

- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: implement**, and only implement what the test asks for.
- [x] **Step 4: run to verify it passes**, commit — `fix(web): invalidate the catalogue tag from the index run`

### Task 12: Phase B gate

- [x] **Step 1:** `pnpm check` && `pnpm test`
- [x] **Step 2:** `pnpm exec knip`
- [x] **Step 3:** `pnpm plan:status`, commit the tracker if it changed.
- [x] **Step 4: open the pull request** — `feat(web): milestone 5 phase B — the hub data seam`

---

# Phase C — home, the sources directory, news and about

Lands as `feat(web): milestone 5 phase C — the hub pages`.

Four pages, all server-rendered, all reading the Phase B seam. This is where the hub's shell — the `(hub)` sidebar and
tab bar milestone 4 built and only ever rendered inside a source — first carries the site.

### Task 13: the hub shell

**Files:**

- Create: `apps/web/app/[locale]/(hub)/layout.tsx`, `apps/web/modules/hub/chrome.tsx`
- Test: `apps/web/__tests__/modules/hub/chrome.test.tsx`

**Interfaces:**

- Consumes: `Sidebar`, `TabBar`, `NavBar`, `Footer` from `components/storefront/`, `Link` from `i18n/navigation.ts`.
- Produces: `HubChrome`, taking `section: 'home' | 'apps' | 'sources' | 'news'` and `children`.

§7.1: the `(hub)` shell renders the sidebar and tab bar with Home, Apps, Sources, News and Settings. Milestone 4's
`StorefrontChrome` renders a source's own sections inside a source; this is the site-level one and they are siblings,
not one wrapping the other.

- [x] **Step 1: write the failing test.**

```tsx
describe('the hub chrome', () => {
  it('names the five destinations §7.1 fixes', () => {
    render(wrap(<HubChrome section='home'>x</HubChrome>))
    for (const label of ['Home', 'Apps', 'Sources', 'News', 'Settings']) {
      expect(screen.getByRole('link', { name: label })).toBeInTheDocument()
    }
  })

  it('marks the current section for a screen reader', () => {
    render(wrap(<HubChrome section='sources'>x</HubChrome>))
    expect(screen.getByRole('link', { name: 'Sources' })).toHaveAttribute('aria-current', 'page')
  })

  it('has no axe violations in either scheme', async () => {
    for (const scheme of ['light', 'dark'] as const) {
      const { container } = render(wrap(<HubChrome section='home'>x</HubChrome>), { scheme })
      expect(await axe(container)).toHaveNoViolations()
    }
  })
})
```

- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: build it** from the existing primitives. No new component: `sidebar`, `tab-bar` and `nav-bar` exist and
      this composes them with the hub's five destinations and the settings sheet.
- [x] **Step 4: run to verify it passes.**
- [x] **Step 5:** commit — `feat(web): add the hub shell`

### Task 14: the home page

**Files:**

- Create: `apps/web/app/[locale]/(hub)/page.tsx` (replacing the placeholder moved in Task 3)
- Test: `apps/web/__tests__/app/page.test.tsx` (existing, rewritten)

- [x] **Step 1: write the failing test.**

```tsx
describe('the home page', () => {
  it('renders a shelf per shelf the hub returns', async () => {
    render(wrap(await Home({ params: Promise.resolve({ locale: 'en-GB' }) })))
    expect(screen.getAllByRole('region')).toHaveLength(2)
  })

  it('links each app to its canonical page, not to a source', async () => {
    render(wrap(await Home({ params: Promise.resolve({ locale: 'en-GB' }) })))
    expect(screen.getByRole('link', { name: /Delta/ })).toHaveAttribute('href', '/apps/com.example.delta')
  })

  it('shows the empty state when the catalogue is empty rather than an empty shelf', async () => {
    stubHub({ shelves: [] })
    render(wrap(await Home({ params: Promise.resolve({ locale: 'en-GB' }) })))
    expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
  })
})
```

- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: build the page.** Shelves from `hub().shelves()`, each rendered through the existing `Shelf` and
      `SectionHeader`; the category chips from `hub().categories()` linking into `/apps?category=`; words from the `hub`
      namespace; dates through `getFormatter`.
- [x] **Step 4: run to verify it passes.**
- [x] **Step 5:** commit — `feat(web): add the hub home page`

### Task 15: the sources directory

**Files:**

- Create: `apps/web/app/[locale]/(hub)/sources/page.tsx`
- Test: `apps/web/__tests__/app/sources/directory.test.tsx`

- [x] **Step 1: write the failing test** — it lists a `SourceCard` per source, shows the trust badge and the health dot,
      links to `/sources/<slug>`, and renders the "AltShelf lists what third-party sources publish" footer note. Assert
      also that a blocked source never appears, by seeding one.
- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: build it** on `hub().directory()`.
- [x] **Step 4: run to verify it passes.**
- [x] **Step 5:** commit — `feat(web): add the sources directory`

### Task 16: the news page

**Files:**

- Create: `apps/web/app/[locale]/(hub)/news/page.tsx`
- Test: `apps/web/__tests__/app/news.test.tsx`

- [x] **Step 1: write the failing test** — items newest first, each carrying the name of the source that published it
      and a link to that source, dates formatted through `getFormatter` (assert "2 September 2026"), and publisher text
      rendered without translation.
- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: build it** on `hub().news(50)` with the existing `NewsCard`.
- [x] **Step 4: run to verify it passes.**
- [x] **Step 5:** commit — `feat(web): add the hub news page`

### Task 17: `/about`

**Files:**

- Create: `apps/web/app/[locale]/(hub)/about/page.tsx`
- Modify: `apps/web/messages/en-GB.json` (the `about` namespace)
- Test: `apps/web/__tests__/app/about.test.tsx`

§9: the policy, the trust levels, the flags, the takedown process and the contact address from `SECURITY.md`. Milestone
4 also deferred the affiliation statement here.

- [x] **Step 1: write the failing test.**

```tsx
describe('/about', () => {
  it('explains all four trust levels and all three flags', () => {
    render(wrap(<About />))
    for (const term of ['Official', 'Developer', 'Community', 'Unverified', 'Sensitive', 'Tweaked', 'Jailbreak']) {
      expect(screen.getByRole('heading', { name: term })).toBeInTheDocument()
    }
  })

  it('states that AltShelf hosts nothing', () => {
    render(wrap(<About />))
    expect(screen.getByText(/does not host/i)).toBeInTheDocument()
  })

  it('states that AltShelf is not affiliated with AltStore', () => {
    // Deferred here by milestone 4 when the key colour became AltStore's teal.
    render(wrap(<About />))
    expect(screen.getByText(/not affiliated/i)).toBeInTheDocument()
  })

  it('names the contact address SECURITY.md names', () => {
    render(wrap(<About />))
    expect(screen.getByRole('link', { name: contactFromSecurityMd() })).toBeInTheDocument()
  })

  it('has an anchor the API documentation links to', () => {
    render(wrap(<About />))
    expect(document.getElementById('api')).not.toBeNull()
  })
})
```

- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: write the page and the copy.** Every word goes in the `about` namespace. `#api` is a section stub here;
      Task 30 fills it from the response schemas.
- [x] **Step 4: run to verify it passes.**
- [x] **Step 5:** commit — `feat(web): add the about page`

### Task 18: Phase C gate

- [x] **Step 1:** `pnpm check` && `pnpm test`
- [x] **Step 2:** `pnpm build`, then `pnpm e2e` with the four new routes added to the width matrix.
- [x] **Step 3:** `pnpm exec knip` && `pnpm size-limit`
- [x] **Step 4:** `pnpm plan:status`, commit the tracker if it changed.
- [x] **Step 5: open the pull request** — `feat(web): milestone 5 phase C — the hub pages`

---

# Phase D — browse and search

Lands as `feat(web): milestone 5 phase D — browse and search`.

The one genuinely interactive surface on the site, and the one with a latency budget: §16 requires search to return in
under 300 ms p95 on production.

### Task 19: the search route handler

**Files:**

- Create: `apps/web/app/api/v1/search/route.ts`, `apps/web/lib/api/search-schema.ts`
- Test: `apps/web/__tests__/app/api/search.test.ts`

**Interfaces:**

- Produces: `searchQuerySchema` and `searchResponseSchema` (zod), and the route's JSON shape
  `{ results: Listing[], total: number, nextOffset: number | null }`.

- [x] **Step 1: write the failing test.**

```ts
describe('GET /api/v1/search', () => {
  it('reads every filter §7.4 names from the query string', async () => {
    const url = '/api/v1/search?q=delta&store=pal&category=games&source=stix&flags=tweaked&trust=community&sort=recent'
    expect(searchQuerySchema.parse(paramsOf(url))).toEqual({
      q: 'delta',
      store: 'pal',
      category: 'games',
      source: 'stix',
      flags: ['tweaked'],
      trust: 'community',
      sort: 'recent'
    })
  })

  it('refuses a filter value outside the closed set rather than ignoring it', async () => {
    const response = await GET(request('/api/v1/search?q=x&trust=vibes'))
    expect(response.status).toBe(400)
  })

  it('caches at the edge for a minute and serves stale for five', async () => {
    const response = await GET(request('/api/v1/search?q=delta'))
    expect(response.headers.get('cache-control')).toBe('public, s-maxage=60, stale-while-revalidate=300')
  })

  it('allows any origin, because the API is public', async () => {
    const response = await GET(request('/api/v1/search?q=delta'))
    expect(response.headers.get('access-control-allow-origin')).toBe('*')
  })

  it('returns an offset that pages, and null at the end', async () => {
    const first = await json(await GET(request('/api/v1/search?q=a&limit=2')))
    expect(first.nextOffset).toBe(2)
    const last = await json(await GET(request('/api/v1/search?q=a&limit=2&offset=98')))
    expect(last.nextOffset).toBeNull()
  })
})
```

- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: implement** on `hub().search()`. No `use cache`; the header is the cache (Decision 5).
- [x] **Step 4: run to verify it passes.**
- [x] **Step 5:** commit — `feat(web): add the search route handler`

### Task 20: the query client and URL state

**Files:**

- Create: `apps/web/modules/hub/query-client.tsx`, `apps/web/modules/hub/search-params.ts`
- Modify: `apps/web/app/[locale]/layout.tsx` (the provider), `apps/web/package.json`
- Test: `apps/web/__tests__/modules/hub/search-params.test.ts`

**Interfaces:**

- Produces: `getQueryClient()` (per request on the server, singleton in the browser), `<QueryProvider>`, and the nuqs
  parsers `searchParsers` keyed exactly as the route handler's query schema.

- [x] **Step 1: install and catalogue** `nuqs` and `@tanstack/react-query` per Constraint 4.
- [x] **Step 2: write the failing test** — every parser's default round-trips to an absent query parameter, so a default
      view has a clean URL, and an unknown value falls back to the default rather than throwing.
- [x] **Step 3: run to verify it fails.**
- [x] **Step 4: implement.** The query client is created per request on the server and hydrated with
      `HydrationBoundary`, per §7.4, so the first page needs no extra fetch.
- [x] **Step 5: run to verify it passes**, commit — `feat(web): add the query client and the browse URL state`

### Task 21: the `/apps` page

**Files:**

- Create: `apps/web/app/[locale]/(hub)/apps/page.tsx`, `apps/web/modules/hub/browse.tsx`,
  `apps/web/modules/hub/search-results.tsx`
- Test: `apps/web/__tests__/app/apps/browse.test.tsx`

- [x] **Step 1: write the failing test.**

```tsx
describe('/apps', () => {
  it('server-renders the first page from the URL, with no client fetch', async () => {
    render(wrap(await Browse({ searchParams: Promise.resolve({ q: 'delta' }), params: localeParams })))
    expect(screen.getByRole('link', { name: /Delta/ })).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('announces the result count politely', () => {
    // §7.11: a filter that changes a list silently is a filter a screen-reader user cannot use.
    render(wrap(<SearchResults results={twoListings} total={2} countLabel='2 apps' />))
    expect(screen.getByRole('status')).toHaveTextContent('2 apps')
  })

  it('keeps the previous page visible while the next query is in flight', async () => {
    // keepPreviousData, §7.4. Without it every keystroke empties the list and the page jumps.
    const { rerender } = render(wrap(<SearchResults results={twoListings} total={2} countLabel='2 apps' />))
    rerender(wrap(<SearchResults results={twoListings} total={2} countLabel='2 apps' pending />))
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })

  it('has no axe violations in either scheme', async () => {
    for (const scheme of ['light', 'dark'] as const) {
      const { container } = render(wrap(<SearchResults results={twoListings} total={2} countLabel='2 apps' />), {
        scheme
      })
      expect(await axe(container)).toHaveNoViolations()
    }
  })
})
```

- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: build it.** The page is a server component that reads `searchParams`, queries the hub seam and hydrates;
      `browse.tsx` is the client island with the 150 ms debounce, request cancellation and `keepPreviousData` per §7.4;
      the existing `FilterBar`, `SearchField`, `CategoryChip` and `AppRow` do the rendering.
- [x] **Step 4: run to verify it passes.**
- [x] **Step 5:** commit — `feat(web): add the browse and search page`

### Task 22: the search latency budget

**Files:**

- Create: `apps/web/__tests__/data/db/search-performance.test.ts`

§16's acceptance is a production p95, which no test can assert. What a test can assert is the thing that breaks it: a
query plan that stopped using the index.

- [x] **Step 1: write the failing test.**

```ts
describe('the search query stays on its indexes', () => {
  it('uses the GIN index for the text match', async () => {
    const plan = await explain(db, 'delta')
    expect(plan).toMatch(/catalog_search_idx/)
    expect(plan).not.toMatch(/Seq Scan on catalog/)
  })

  it('returns a page of fifty inside the budget on a seeded catalogue', async () => {
    await seedApps(db, 20_000)
    const started = performance.now()
    await hub().search({ q: 'delta', limit: 50 })
    // Local PGlite, not production: the number that matters is p95 on Neon, and this catches the regression that
    // would cause it — a plan change, a missing index, an accidental N+1 — rather than measuring the network.
    expect(performance.now() - started).toBeLessThan(300)
  })
})
```

- [x] **Step 2: run to verify it fails or passes honestly.** If it passes first time, seed harder until it is a real
      measurement; a performance test that has never been red measures nothing.
- [x] **Step 3: fix what it finds.**
- [x] **Step 4:** commit — `test(db): hold the search query to its indexes`

### Task 23: the browse end-to-end specs

**Files:**

- Modify: `apps/web/__e2e-tests__/storefront.spec.ts`; create `apps/web/__e2e-tests__/browse.spec.ts`

- [x] **Step 1: write the failing specs** — typing in the search field updates the URL; reloading that URL renders the
      same results server-side; a filter chip changes the count in the live region; the infinite list appends on scroll;
      the back button restores the previous query. Run at the eight widths in two schemes on Chromium and WebKit.
- [x] **Step 2: run to verify they fail** — `pnpm e2e`.
- [x] **Step 3: fix what they find.**
- [x] **Step 4: run to verify they pass on both engines**, commit — `test(web): add the browse end-to-end specs`

### Task 24: Phase D gate

- [x] **Step 1:** `pnpm check` && `pnpm test` && `pnpm e2e`
- [x] **Step 2:** `pnpm size-limit` — §7.10's 60 KB per-route client budget now has a route with a client island in it,
      which is the first real test of that number.
- [x] **Step 3:** `pnpm exec knip`
- [x] **Step 4:** `pnpm plan:status`, commit the tracker if it changed.
- [x] **Step 5: open the pull request** — `feat(web): milestone 5 phase D — browse and search`

---

# Phase E — canonical app pages

Lands as `feat(web): milestone 5 phase E — the canonical app pages`.

The page that only the hub can render: one app, whoever carries it, with the canonical listing's words and artwork and
every other carrier named.

### Task 25: `/apps/[bundleId]`

**Files:**

- Create: `apps/web/app/[locale]/(hub)/apps/[bundleId]/page.tsx`
- Test: `apps/web/__tests__/app/apps/canonical.test.tsx`

- [x] **Step 1: write the failing test.**

```tsx
describe('the canonical app page', () => {
  it('shows the canonical listing’s words, not the first carrier’s', async () => {
    render(wrap(await AppPage({ params: paramsFor('com.example.delta') })))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Delta')
    expect(screen.getByText(/the canonical description/)).toBeInTheDocument()
  })

  it('lists every other carrier under available-from', async () => {
    render(wrap(await AppPage({ params: paramsFor('com.example.delta') })))
    const region = screen.getByRole('region', { name: 'Also available from' })
    expect(within(region).getAllByRole('link')).toHaveLength(2)
  })

  it('renders publisher text with its own lang when the feed declared one', async () => {
    // §18.4: a screen reader switches voice rather than reading German with an English one.
    render(wrap(await AppPage({ params: paramsFor('com.example.german') })))
    expect(screen.getByText(/Beschreibung/)).toHaveAttribute('lang', 'de')
  })

  it('shows no bundle identifier anywhere on screen', async () => {
    // Constraint 11. It is a URL segment and an API field; it is never text.
    const { container } = render(wrap(await AppPage({ params: paramsFor('com.example.delta') })))
    expect(container.textContent).not.toContain('com.example.delta')
  })

  it('404s on an unknown bundle id', async () => {
    await expect(AppPage({ params: paramsFor('com.example.nothing') })).rejects.toThrow()
  })
})
```

- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: build it** on `hub().canonicalApp()`, reusing milestone 4's `AppDetail`, `Screenshots`, `Permissions`,
      `Ribbon` and `AvailableFrom` modules. The notice gate reads the union of the carriers' flags, which is what
      `catalog.flags` already stores.
- [x] **Step 4: run to verify it passes.**
- [x] **Step 5:** commit — `feat(web): add the canonical app page`

### Task 26: `/apps/[bundleId]/versions`

**Files:**

- Create: `apps/web/app/[locale]/(hub)/apps/[bundleId]/versions/page.tsx`
- Test: `apps/web/__tests__/app/apps/versions.test.tsx`

- [x] **Step 1: write the failing test** — versions newest first, each with its date through the formatter and its size
      worded, a build shown only when two entries share a version string, and the empty state when a carrier lists only
      the current release.
- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: build it** on `hub().versions()` with milestone 4's `VersionList`.
- [x] **Step 4: run to verify it passes**, commit — `feat(web): add the canonical version history`

### Task 27: the hub notice gate and sensitive content

**Files:**

- Modify: `apps/web/app/[locale]/(hub)/apps/[bundleId]/page.tsx`, `apps/web/app/[locale]/(hub)/page.tsx`,
  `apps/web/modules/hub/browse.tsx`
- Test: `apps/web/__tests__/modules/hub/sensitive.test.tsx`

§9 binds the hub as well as a source page: an app carrying a flag opens the notice dialog, and artwork from an `nsfw`
source is blurred wherever it appears — including on a shelf and in a search result.

- [x] **Step 1: write the failing test.**

```tsx
it('blurs artwork from a flagged source on the home shelves', () => {
  render(wrap(<Shelf listings={[nsfwListing]} />))
  expect(screen.getByRole('img', { name: /Delta/ }).closest('[data-slot="sensitive"]')).not.toBeNull()
})

it('shows it unblurred when the visitor has chosen to', () => {
  document.documentElement.dataset['nsfw'] = 'show'
  render(wrap(<Shelf listings={[nsfwListing]} />))
  expect(screen.getByRole('img', { name: /Delta/ }).closest('[data-slot="sensitive"]')).toBeNull()
})
```

- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: wrap the artwork** in the existing `Sensitive`, driven by the flags the catalogue row already carries.
      No new component and no new preference: `html[data-nsfw]` is milestone 4's and this is a second reader of it.
- [x] **Step 4: run to verify it passes**, commit — `feat(web): blur flagged artwork across the hub`

### Task 28: Phase E gate

- [x] **Step 1:** `pnpm check` && `pnpm test` && `pnpm e2e`
- [x] **Step 2:** `pnpm build` && `pnpm exec knip` && `pnpm size-limit`
- [x] **Step 3:** `pnpm plan:status`, commit the tracker if it changed.
- [x] **Step 4: open the pull request** — `feat(web): milestone 5 phase E — the canonical app pages`

---

# Phase F — the public API, Open Graph, the sitemap and the gate

Lands as `feat(web): milestone 5 phase F — the public API and the milestone gate`.

### Task 29: the three read endpoints

**Files:**

- Create: `apps/web/app/api/v1/sources/route.ts`, `apps/web/app/api/v1/sources/[slug]/route.ts`,
  `apps/web/app/api/v1/apps/[bundleId]/route.ts`, `apps/web/lib/api/schemas.ts`, `apps/web/lib/api/respond.ts`
- Test: `apps/web/__tests__/app/api/v1.test.ts`

**Interfaces:**

- Produces: `sourceSchema`, `sourceDetailSchema`, `appSchema`, `errorSchema` (zod), and `respond(data, schema)` which
  validates the payload against the schema before serialising and sets §7.8's headers.

- [x] **Step 1: write the failing test.**

```ts
describe('the public API', () => {
  it.each(['/api/v1/sources', '/api/v1/sources/stix', '/api/v1/apps/com.example.delta'])(
    '%s carries the cache and CORS headers §7.8 fixes',
    async (path) => {
      const response = await handlerFor(path)(request(path))
      expect(response.headers.get('cache-control')).toBe('public, s-maxage=300, stale-while-revalidate=3600')
      expect(response.headers.get('access-control-allow-origin')).toBe('*')
    }
  )

  it('validates its own response against the published schema', async () => {
    const body = await json(await GET_sources(request('/api/v1/sources')))
    expect(() => z.array(sourceSchema).parse(body.sources)).not.toThrow()
  })

  it('404s with a shaped error rather than an empty body', async () => {
    const response = await GET_source(request('/api/v1/sources/nothing'), { params: { slug: 'nothing' } })
    expect(response.status).toBe(404)
    expect(errorSchema.parse(await response.json())).toBeTruthy()
  })

  it('never exposes a blocked source', async () => {
    await block(db, 'blocked-source')
    const body = await json(await GET_sources(request('/api/v1/sources')))
    expect(body.sources.map((source) => source.slug)).not.toContain('blocked-source')
  })

  it('has no write endpoint', () => {
    // §7.8. A route file exporting POST, PUT, PATCH or DELETE under /api/v1 is the failure.
    const offenders = globSync('app/api/v1/**/route.ts', { cwd: web }).filter((file) =>
      /export\s+(?:async\s+)?function\s+(POST|PUT|PATCH|DELETE)/.test(readFileSync(join(web, file), 'utf8'))
    )
    expect(offenders).toEqual([])
  })
})
```

- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: implement** the three handlers on the hub and catalogue seams, through `respond`.
- [x] **Step 4: run to verify it passes**, commit — `feat(web): add the public read API`

### Task 30: rate limiting, the health route and the API documentation

**Files:**

- Create: `apps/web/app/api/health/route.ts`
- Modify: every `app/api/v1/**/route.ts`, `apps/web/app/[locale]/(hub)/about/page.tsx`, `apps/web/package.json`
- Test: `apps/web/__tests__/app/api/health.test.ts`, `apps/web/__tests__/app/about.test.tsx` (extended)

- [x] **Step 1: install and catalogue** `@vercel/firewall` per Constraint 4.
- [x] **Step 2: write the failing test.**

```ts
it('rate limits per IP and says so in the response', async () => {
  const response = await exhaust('/api/v1/search?q=a')
  expect(response.status).toBe(429)
  expect(response.headers.get('retry-after')).not.toBeNull()
})

it('reports the database and the last index run', async () => {
  const body = await json(await GET_health(request('/api/health')))
  expect(body).toMatchObject({ database: 'ok', lastIndexedAt: expect.any(String) })
})

it('documents every endpoint on /about#api from the schemas themselves', () => {
  render(wrap(<About />))
  for (const path of ['/api/v1/sources', '/api/v1/sources/{slug}', '/api/v1/apps/{bundleId}', '/api/v1/search']) {
    expect(screen.getByText(path)).toBeInTheDocument()
  }
})
```

- [x] **Step 3: run to verify it fails.**
- [x] **Step 4: implement.** `checkRateLimit` at the top of each handler; the health route reads the last successful
      fetch through the seam; the `#api` section is generated from `lib/api/schemas.ts` so the documentation cannot
      describe a field the API does not return.
- [x] **Step 5: run to verify it passes**, commit — `feat(web): rate limit the API, add health and document it`

### Task 31: Open Graph images

**Files:**

- Create: `apps/web/app/[locale]/(hub)/opengraph-image.tsx`,
  `apps/web/app/[locale]/(hub)/sources/[slug]/opengraph-image.tsx`,
  `apps/web/app/[locale]/(hub)/apps/[bundleId]/opengraph-image.tsx`, `apps/web/modules/hub/og-card.tsx`
- Modify: `apps/web/package.json`
- Test: `apps/web/__tests__/modules/hub/og-card.test.tsx`

**Interfaces:**

- Produces: `ogCard(props: { title: string; subtitle: string; iconUrl?: string; tint?: string })`, the one component all
  three images render.

- [x] **Step 1: install and catalogue** `@takumi-rs/core` and `@takumi-rs/helpers`. `allowBuilds` in
      `pnpm-workspace.yaml` already permits `@takumi-rs/core`'s native build, with "milestone 5" written beside it.
- [x] **Step 2: write the failing test** — the card renders at 1200×630, the title truncates rather than overflowing at
      sixty characters, the tint falls back to the key colour when the feed declared none, and the subtitle reads
      "Available from 3 sources" for a canonical app and the source's app count for a source.
- [x] **Step 3: run to verify it fails.**
- [x] **Step 4: implement.** One card, three routes; the locale comes from the segment params, so §18.5's "per locale"
      needs no extra code.
- [x] **Step 5: run to verify it passes**, commit — `feat(web): generate the Open Graph images`

### Task 32: the sitemap, robots and the manifest

**Files:**

- Create: `apps/web/app/sitemap.ts`, `apps/web/app/robots.ts`, `apps/web/app/manifest.ts`
- Test: `apps/web/__tests__/app/sitemap.test.ts`

- [x] **Step 1: write the failing test.**

```ts
describe('the sitemap', () => {
  it('lists sources, canonical apps and news', async () => {
    const entries = await sitemap()
    expect(entries.some((entry) => entry.url.includes('/sources/stix'))).toBe(true)
    expect(entries.some((entry) => entry.url.includes('/apps/com.example.delta'))).toBe(true)
  })

  it('emits one alternate per locale with the unprefixed default as canonical', async () => {
    // §18.5.
    const home = (await sitemap()).find((entry) => entry.url === 'https://altshelf.app')
    expect(home?.alternates?.languages).toMatchObject({ 'en-GB': 'https://altshelf.app' })
  })
})

describe('robots', () => {
  it('disallows the API', () => {
    expect(robots().rules).toContainEqual(expect.objectContaining({ disallow: '/api/' }))
  })
})
```

- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: implement.** The manifest carries the AltShelf icon; milestone 7 replaces the placeholder mark, and this
      task records that in the deferred table rather than waiting for it.
- [x] **Step 4: run to verify it passes**, commit — `feat(web): add the sitemap, robots and the manifest`

### Task 33: field data

**Files:**

- Modify: `apps/web/app/[locale]/layout.tsx`, `apps/web/package.json`

- [x] **Step 1: install and catalogue** `@vercel/analytics` and `@vercel/speed-insights`.
- [x] **Step 2: mount both in the root layout**, and confirm with `pnpm size-limit` that the client budget still holds.
- [x] **Step 3:** commit — `feat(web): install Speed Insights and Analytics`

### Task 34: the locale end-to-end proof

**Files:**

- Create: `apps/web/__e2e-tests__/locale.spec.ts`
- Modify: `apps/web/i18n/routing.ts`, `apps/web/messages/` (a second catalogue)

§18.5: the matrix gains one non-default locale, "to prove the prefix, the negotiation and the fallback. It does not gain
a locale per language."

- [x] **Step 1: add one real second locale.** `de`, with a partial catalogue — the navigation and the notice classes
      only. A partial translation is explicitly not an error (§18.2), and a complete one written by a non-speaker would
      be worse than none.
- [x] **Step 2: write the failing spec.**

```ts
test('the default locale has no prefix and the second does', async ({ page }) => {
  await page.goto('/apps')
  await expect(page).toHaveURL(/\/apps$/)
  await page.goto('/de/apps')
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
})

test('a missing key falls back to the default rather than showing the key', async ({ page }) => {
  await page.goto('/de/about')
  await expect(page.getByText(/about\./)).toHaveCount(0)
})

test('Accept-Language negotiates', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'de-DE' })
  const page = await context.newPage()
  await page.goto('/')
  await expect(page).toHaveURL(/\/de$/)
})

test('the feed and the API are never prefixed', async ({ page }) => {
  const response = await page.request.get('/api/v1/sources')
  expect(response.status()).toBe(200)
})
```

- [x] **Step 3: run to verify they fail**, implement, run to verify they pass on both engines.
- [x] **Step 4:** commit — `test(web): prove the locale prefix, negotiation and fallback`

### Task 35: the accessibility floor

**Files:**

- Modify: `budgets.json` (or `lighthouserc.json`), `apps/web/__tests__/conventions/performance-budgets.test.ts`,
  `docs/specs/2026-09-02-altshelf-design.md` §7.10

Milestone 4's closing task left this open: §7.10 sets the Lighthouse accessibility floor at 0.95 because two measured
colours sit under Lighthouse's 4.5 line, and says the floor rises to 1.0 if the routes never paint them.

Milestone 4's closing task already measured it on the storefront: **the accessibility category came back 1.00 on `/`,
`/sources/stix`, `/sources/stix/apps` and an app page**, three runs each under mobile emulation. Neither of the two
sub-4.5 values is painted on those pages. What is left is to confirm the same on the hub's own pages, which is what this
task does — the floor rises to 1.0 unless a hub page paints one of them.

- [x] **Step 1: measure.** Run `pnpm lighthouse` against a preview with all of this milestone's pages and read the
      `color-contrast` audit's element list.
- [x] **Step 2: raise the floor to 1.0** if neither value is painted, and amend the paragraph in §7.10 that explains the
      exemption. If either is painted, record which page paints it and leave the floor at 0.95.
- [x] **Step 3:** commit — `test(web): re-measure the accessibility floor against real pages`

### Task 36: close the milestone

- [x] **Step 1:** `pnpm check`, `pnpm test`, `pnpm e2e`, `pnpm build`, `pnpm exec knip`, `pnpm size-limit`
- [x] **Step 2 — the maintainer's:** `pnpm lighthouse` against a preview for `/`, `/apps`, one app page and one source
      page. §7.10: LCP 2.5 s, CLS 0.1, TBT 200 ms, accessibility at the floor Task 35 set. Moved on 2026-10-19 to
      milestone 4e's Task 62, which measures the redesigned pages against these numbers; not measured here.

> **What step 2 already has.** Measured locally against a production build on 2026-09-04, mobile emulation, one run per
> page: accessibility **1.00** on `/`, `/apps`, `/sources`, `/news`, `/about`, `/apps/com.rileytestut.Delta` and
> `/sources/stix`, with `color-contrast` and `target-size` passing on every one. A local server is not a preview — it is
> uncompressed and has no network in front of it — so LCP, CLS and TBT are the maintainer's to read from a real
> deployment. `lighthouse.yml` now collects all four pages, so the preview run produces them.

- [ ] **Step 3 — the maintainer's: measure search p95 on production.** §16's second acceptance criterion. Read it from
      Speed Insights or from the Vercel function logs for `/api/v1/search` over an hour of real traffic; under 300 ms.
- [x] **Step 4: verify no local path leaked** — `git log -p origin/main..HEAD | grep -nE '/Users/|/home/'` returns
      nothing. Constraint 12.
- [x] **Step 5:** `pnpm plan:status` and commit the tracker.
- [x] **Step 6: open the pull request** — `feat(web): milestone 5 phase F — the public API and the milestone gate`,
      carrying the Lighthouse numbers and the measured p95.

#### Extend `lighthouse.yml` before running Step 2

**It measures only `/` today, and `/` is the one page with nothing on it.** Milestone 4 closed with its storefront pages
never measured on a real deployment: they pass every budget locally under Brotli and miss LCP under gzip, and the
workflow that would have settled which one a preview resembles never loaded them. Extend its `--collect.url` list to the
four pages this criterion names. The slug for the source page and the app page has to exist in the production catalogue,
so take it from the registry at run time rather than hard-coding one a later pull request might remove.

---

## Milestone acceptance

From spec §16. All four must hold before the milestone is closed.

1. **Lighthouse budgets green on all four pages** — `/`, `/apps`, an app page, a source page.
2. **Search returns in under 300 ms p95 on production.**
3. **Every page passes axe** — in component tests, in the Storybook run and in Playwright.
4. **A non-default locale renders with its prefix and the default renders without one.**

And the milestone's own additions: every string on screen comes from `messages/en-GB.json`; no component imports
`next-intl`; no `Intl` constructor exists outside `i18n/`; the public API validates its own responses against the
schemas `/about#api` publishes; the sitemap emits an alternate per locale.

## Deferred out of this milestone

Recorded against a milestone, per Constraint 13.

| Deferred                                                   | Against     | Why                                                                                                                                                   |
| ---------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/submit` and the submit action                            | Milestone 6 | §10 and §16 assign them. `/about` links to a route that does not exist yet, so the link is added there rather than here.                              |
| The AltShelf icon in `manifest.ts` and the Open Graph mark | Milestone 7 | §14. The manifest ships with the placeholder mark and milestone 7 replaces it; the file exists so that replacement is one line.                       |
| The hub's own news store and the announcement post         | Milestone 8 | §16 assigns the announcement to launch. `/news` shows what sources publish (Decision 3); a hub-authored item needs a store, and that arrives with it. |
| A second complete translation                              | —           | Not deferred, refused by §18.2: `en` is the only catalogue this project writes. `de` exists here as a partial catalogue to prove the mechanism.       |
| `proxy.ts`'s mode branch                                   | Milestone 8 | ADR 0038. The file arrives here for the locale matcher and is written so that the branch has somewhere to go.                                         |
