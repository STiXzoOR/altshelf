import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'
import { describe, expect, it } from 'vitest'

/**
 * A page depends on its address alone (ADR 0048).
 *
 * The edge keeps one copy of a response per address and hands it to everybody. A page that read the request — a cookie,
 * a header — would be kept as one reader's and served to the next. The store and the locale are in the path instead.
 *
 * A page the path describes fails when it reads one. The three pages that read a query do not: they render, and the edge
 * keeps the result. For those three this scan is the whole defence, so it covers everything they can be made of.
 */
const web = join(import.meta.dirname, '../..')
const packages = join(web, '../../packages')

const SOURCE = '**/*.{ts,tsx,mts,js,jsx,mjs,cjs}'

/** Every file of the site and of the packages it is built from. Tests and stories are not served to anybody. */
const sources = [
  ...globSync([SOURCE], {
    cwd: web,
    ignore: [
      '**/node_modules/**',
      '__tests__/**',
      '__e2e-tests__/**',
      'stories/**',
      'storybook-static/**',
      'test-artifacts/**'
    ]
  }).map((file) => ({ file, text: readFileSync(join(web, file), 'utf8') })),
  ...globSync([`*/src/${SOURCE}`], { cwd: packages }).map((file) => ({
    file: `packages/${file}`,
    text: readFileSync(join(packages, file), 'utf8')
  }))
]

/** The modules that hand over the request, or read it themselves: BotID and the firewall look for its headers. */
const REQUEST_MODULE =
  /['"](?:next\/headers|next\/server|next\/dist\/server\/[\w/-]*(?:cookies|headers)|botid\/server|@vercel\/(?:firewall|functions)[\w/-]*)(?:\.js)?['"]/

/** A module named in quotes is imported, whichever way: `import`, `export … from`, `import()` or `require()`. */
const readsRequest = (text: string): boolean =>
  REQUEST_MODULE.test(text) || /\b(?:request|req)\.(?:headers|cookies)\b/.test(text)

/** The files that may read a request, and why none of them can be part of what the edge keeps. */
const MAY_READ: Record<string, string> = {
  'actions/submit-source.ts': 'a server action: it answers one POST from one reader, and the edge keeps no POST',
  'app/sw.ts': 'the service worker: it runs in the browser, and asks whether a request is the router’s',
  'lib/api/respond.ts': 'the rate limit of the public API, given the request by a route handler',
  'lib/cron-auth.ts': 'the check of the bearer secret, given the request by a route handler',
  'proxy.ts': 'chooses the language before the cache is asked, and only ever answers with a redirect'
}

describe('a page depends on its address alone', () => {
  it('covers the pages, and everything they can be made of', () => {
    const files = sources.map((source) => source.file)

    expect(
      files.filter((file) => file.startsWith('app/[locale]/[store]/') && file.endsWith('page.tsx')).length
    ).toBeGreaterThan(10)
    for (const folder of ['actions', 'components', 'data', 'hooks', 'i18n', 'lib', 'modules', 'packages/ui/src']) {
      expect(
        files.some((file) => file.startsWith(`${folder}/`)),
        folder
      ).toBe(true)
    }
  })

  it.each([
    "import { cookies } from 'next/headers'",
    'import { headers } from "next/headers"',
    "const { cookies } = await import('next/headers')",
    "const next = require('next/headers.js')",
    "export { cookies } from 'next/headers'",
    "import { cookies } from 'next/dist/server/request/cookies'",
    "import { checkBotId } from 'botid/server'",
    "const agent = request.headers.get('user-agent')"
  ])('knows a read of the request when it sees one: %s', (line) => {
    expect(readsRequest(line)).toBe(true)
  })

  it('no page under [store] reads cookies() or headers()', () => {
    const readers = sources.filter((source) => readsRequest(source.text)).map((source) => source.file)

    // Equal rather than contained: a name that no longer reads one is a hole waiting for the next file of that name.
    expect(readers.toSorted()).toEqual(Object.keys(MAY_READ).toSorted())
  })

  it('no page can reach a file that may, except by the action it posts to', () => {
    const importers = sources
      .filter((source) => /['"][^'"]*\/(?:respond|cron-auth|proxy)(?:\.ts)?['"]/.test(source.text))
      .map((source) => source.file)

    expect(importers.length).toBeGreaterThan(0)
    expect(importers.filter((file) => !/^app\/api\/.*\/route\.ts$/.test(file))).toEqual([])
    // The directive is what makes the import a reference to an address and not a part of the page.
    expect(sources.find((source) => source.file === 'actions/submit-source.ts')?.text).toMatch(/^'use server'$/m)
  })

  it('every page is under [store], so the cookie cannot be forgotten', () => {
    const outside = globSync(['app/**/page.tsx'], { cwd: web }).filter(
      (file) => !file.startsWith('app/[locale]/[store]/')
    )

    expect(outside).toEqual([])
  })

  it('every page that translates says its locale first, because the fallback is a request header', () => {
    // `getTranslations` asks `headers()` for the locale unless `setRequestLocale` was called in the same render, and
    // a page's metadata is a render of its own.
    const pages = sources.filter((source) => /^app\/\[locale\]\/.*\/(page|opengraph-image)\.tsx$/.test(source.file))
    const offenders = pages.filter((page) => {
      const [, ...renders] = page.text.split(/^export (?:default )?async function /m)

      return renders.some((body) => {
        const reads = body.search(/await (getTranslations|getFormatter|getLocale|getMessages)\(/)
        const says = body.indexOf('setRequestLocale(')
        return reads !== -1 && (says === -1 || says > reads)
      })
    })

    expect(offenders.map((page) => page.file)).toEqual([])
  })
})
