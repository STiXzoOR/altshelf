import { expect, test } from '@playwright/test'

/**
 * What the six languages do that a unit test cannot see (ADR 0050). `locale.spec.ts` has the mechanism, on German.
 */
const NAMES = ['English (UK)', 'Deutsch', 'Ελληνικά', 'Español', 'Français', 'Português (Brasil)']

for (const [asked, prefix, lang] of [
  ['el-GR', '/el', 'el'],
  ['es-419', '/es', 'es'],
  ['fr-CA', '/fr', 'fr'],
  ['pt-PT', '/pt-BR', 'pt-BR'],
  ['it-IT', '', 'en-GB']
] as const) {
  test.describe(`a browser that asks for ${asked}`, () => {
    test.use({ locale: asked })

    test(`has the page in ${lang}, with what was asked of it`, async ({ page }) => {
      await page.goto('/sources?trust=official')

      await expect(page).toHaveURL(new RegExp(`//[^/]+${prefix}/sources\\?trust=official$`))
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
    })
  })
}

test('one reader’s language never reaches the next', async ({ request }) => {
  const languageOf = async (languages: string, cookie = '') => {
    const html = await (await request.get('/about', { headers: { 'accept-language': languages, cookie } })).text()
    return /<html[^>]* lang="([^"]*)"/.exec(html)?.[1]
  }

  expect(await languageOf('el-GR,el;q=0.9')).toBe('el')
  expect(await languageOf('en-GB')).toBe('en-GB')
  expect(await languageOf('en-GB', 'NEXT_LOCALE=pt-BR')).toBe('pt-BR')
  expect(await languageOf('fr-FR', 'NEXT_LOCALE=en-GB')).toBe('en-GB')
  expect(await languageOf('en-GB')).toBe('en-GB')
})

test.describe('the choice of a language', () => {
  test.use({ locale: 'de-DE' })

  test('has all six by their own names, and stays though the browser asks for another', async ({ page, context }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/about')
    const footer = page.getByRole('contentinfo').locator('[data-slot="footer-locales"]')
    await expect(footer.getByRole('link')).toHaveText(NAMES)

    await footer.getByRole('link', { name: 'Ελληνικά' }).click()
    await expect(page).toHaveURL(/\/el\/about$/)
    const chosen = (await context.cookies()).find((cookie) => cookie.name === 'NEXT_LOCALE')
    expect(chosen?.value).toBe('el')
    // Not a session's: it is there after the browser was closed.
    expect(chosen?.expires).toBeGreaterThan(Date.now() / 1000 + 5 * 24 * 60 * 60)

    await page.goto('/about')
    await expect(page).toHaveURL(/\/el\/about$/)
  })
})

test.describe('a choice whose cookie Safari has ended', () => {
  test.use({ locale: 'de-DE' })

  for (const [chosen, opened, seen, lang] of [
    ['en-GB', '/sources?trust=official', '/sources?trust=official', 'en-GB'],
    ['el', '/about', '/el/about', 'el'],
    // A link somebody sent says which language it is in.
    ['en-GB', '/fr/about', '/fr/about', 'fr']
  ] as const) {
    test(`of ${chosen} still has ${opened} at ${seen}`, async ({ page, context }) => {
      // No page of the site, which would act on the record as soon as it is there.
      await page.goto('/robots.txt')
      await page.evaluate((language) => localStorage.setItem('altshelf-language', language), chosen)
      await context.clearCookies()

      await page.goto(opened)

      await expect
        .poll(async () => (await context.cookies()).find((it) => it.name === 'NEXT_LOCALE')?.value)
        .toBe(chosen)
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
      await expect.poll(() => new URL(page.url()).pathname + new URL(page.url()).search).toBe(seen)
    })
  }
})

test('a page of ours names its languages, and a publisher’s asks a crawler to leave them alone', async ({
  request
}) => {
  const htmlOf = async (path: string) => await (await request.get(path)).text()
  const others = (html: string) => html.match(/<link rel="alternate" hrefLang="[^"]*"/gi) ?? []
  const footer = (html: string) => /data-slot="footer-locales".*?<\/ul>/s.exec(html)?.[0].match(/<a [^>]*>/g) ?? []

  const ours = await htmlOf('/de/categories/utilities')
  expect(others(ours)).toHaveLength(7)
  expect(footer(ours)).toHaveLength(6)
  expect(footer(ours).filter((link) => link.includes('nofollow'))).toEqual([])

  const theirs = await htmlOf('/el/apps/com.rileytestut.Delta')
  expect(others(theirs)).toEqual([])
  expect(footer(theirs).filter((link) => link.includes('rel="nofollow"'))).toHaveLength(6)
  expect(theirs).toMatch(/property="og:url" content="[^"]*\/el\/apps\/com\.rileytestut\.Delta"/)
})

test('a Greek share image is a picture of its own', async ({ request }) => {
  const picture = await request.get('/el/guide/opengraph-image')

  expect(picture.status()).toBe(200)
  expect(picture.headers()['content-type']).toBe('image/png')
})

test('capitals drop their accents in Greek', async ({ page }) => {
  await page.goto('/el/about')
  // `innerText` is the words as they are drawn.
  const drawn = await page.evaluate(() => {
    const words = document.createElement('p')
    words.className = 'uppercase'
    words.textContent = 'Σήμερα'
    document.querySelector('main')?.append(words)
    return words.innerText
  })

  expect(drawn).toBe('ΣΗΜΕΡΑ')
})
