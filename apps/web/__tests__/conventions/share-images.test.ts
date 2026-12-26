import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'
import { describe, expect, it } from 'vitest'

/**
 * No page can be shared blank.
 *
 * A page needs two things for a link to it to have a picture: an `opengraph-image.tsx` at its own address, and metadata
 * that names it. The image stands outside `(hub)`, in a folder with the page's address, and not beside `page.tsx`: inside
 * a route group Next adds a hash to an image's address, which `lib/store-routes.ts` could not know, and it would write
 * the hidden store into every page's `og:image` (ADR 0048). A missing picture looks like nothing at all from the inside,
 * so this is what says so.
 */
const web = join(import.meta.dirname, '../..')
const PAGES = 'app/[locale]/[store]/(hub)/'
const IMAGE = 'opengraph-image.tsx'

/** Pages nobody can share, because they answer with another page's address. */
const REDIRECTS = ['app/[locale]/[store]/(hub)/submit/page.tsx']

const read = (file: string): string => readFileSync(join(web, file), 'utf8')

// Not the crawlers' copies, which are these same pages: `crawled-pages.test.ts` holds each to its own.
const pages = globSync(['app/**/page.tsx', '!**/crawled/**'], { cwd: web }).map((file) => ({
  file,
  source: read(file)
}))

/** A page search engines are told to leave alone is not one to share either. */
const isHidden = (source: string): boolean => /robots:\s*\{[^}]*index:\s*false/.test(source)

const shared = pages.filter((page) => !REDIRECTS.includes(page.file) && !isHidden(page.source))

/** The end of a list's address that says an order and a page of it. They are the list's, and its picture is theirs. */
const ORDER_AND_PAGE = /\[{1,2}\.{3}list\]{1,2}\//

/** Where a page's image is: the page's folder without the route groups, which are not part of an address. */
const imageOf = (page: string): string =>
  page
    .replaceAll(/\([^)]+\)\//g, '')
    .replace(ORDER_AND_PAGE, '')
    .replace(/page\.tsx$/, IMAGE)

const images = globSync([`app/**/${IMAGE}`], { cwd: web })

describe('every page that can be shared has a share image', () => {
  it('finds the pages it guards', () => {
    expect(shared.length).toBeGreaterThanOrEqual(13)
    expect(pages.every((page) => page.file.startsWith(PAGES))).toBe(true)
  })

  it.each(shared)('$file', (page) => {
    expect(existsSync(join(web, imageOf(page.file))), `missing: ${imageOf(page.file)}`).toBe(true)
  })

  it.each(shared)('$file names it', (page) => {
    // Both write `openGraph.images`; a page that wrote `openGraph` itself would lose it.
    expect(page.source).toMatch(/\b(pageMetadata|sharePreview)\(/)
    expect(page.source).not.toMatch(/openGraph:/)
  })

  it('every order and page of a list names the list’s image, and not one at its own address', () => {
    const lists = shared.filter((page) => ORDER_AND_PAGE.test(page.file))

    expect(lists.length).toBeGreaterThan(0)
    for (const page of lists) {
      expect(page.source, page.file).toMatch(/^ +picture: /m)
    }
  })

  it('leaves out only pages that redirect', () => {
    for (const file of REDIRECTS) {
      expect(read(file), file).toMatch(/^ {2}redirect\(/m)
      expect(read(file), file).not.toMatch(/return/)
    }
  })

  it('gives a page that is not there none, where Next would write the place of the file', () => {
    // A page that answers 404 has no metadata of its own, so it takes the layout's.
    expect(read('app/[locale]/[store]/layout.tsx')).toMatch(/openGraph: \{ images: \[\] \}/)
  })

  it('has no image without a page, and none inside a route group', () => {
    expect(images.toSorted()).toEqual([...new Set(shared.map((page) => imageOf(page.file)))].toSorted())
  })

  it.each(images)('%s is the size and the type its page says it is', (file) => {
    expect(read(file)).toMatch(/^export const size = OG_SIZE$/m)
    expect(read(file)).toMatch(/^export const contentType = 'image\/png'$/m)
    // An image is a route handler, where `setRequestLocale` has nothing to remember with: next-intl would ask a header
    // for the language, find none and answer in English. So it is handed over, here and to every translation below.
    expect(read(file)).toMatch(/Card\(params\.locale[,)]/)
  })

  it('no card translates without being told into which language', () => {
    expect(read('modules/hub/og-subjects.ts')).not.toMatch(/getTranslations\((?!\{ locale, namespace: ')/)
  })
})
