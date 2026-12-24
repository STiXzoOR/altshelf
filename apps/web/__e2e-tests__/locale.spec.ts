import { expect, test } from '@playwright/test'

/**
 * §18.5's proof: the prefix, the negotiation and the fallback, on one non-default locale.
 *
 * `de` is a partial catalogue on purpose — the navigation and the notice classes and nothing else — so these also
 * prove that a page whose words have not been translated still renders in English rather than showing a key.
 */
test('the default locale has no prefix and the second does', async ({ page }) => {
  await page.goto('/apps')
  await expect(page).toHaveURL(/\/apps$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB')

  await page.goto('/de/apps')
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
})

test('the translated words are translated', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/de')

  await expect(page.getByRole('link', { name: 'Quellen' }).first()).toBeVisible()
})

test('a missing key falls back to the default rather than showing the key', async ({ page }) => {
  // The directory's own words are translated in part: the note at its foot is read on the server, and the form for a
  // new source is read in the browser. Both are English in every language still.
  await page.goto('/de/sources')

  // A key that reached the screen would read as `hub.` or `submit.` followed by its name.
  await expect(page.getByRole('main').getByText(/AltShelf lists what third-party sources publish\./)).toBeVisible()
  await expect(page.getByText(/hub\./)).toHaveCount(0)

  await page.goto('/de/sources?submit=true')
  await expect(page.getByLabel('GitHub username')).toBeVisible()
  await expect(page.getByText(/submit\./)).toHaveCount(0)
})

test('the pages that explain are translated whole', async ({ page }) => {
  await page.goto('/de/guide')
  await expect(page.getByRole('heading', { level: 1, name: 'So wird installiert' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Wähle deinen Store' })).toBeVisible()

  await page.goto('/de/about')
  await expect(page.getByRole('heading', { name: 'Was AltShelf ist' })).toBeVisible()
})

test('Accept-Language negotiates', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'de-DE' })
  const page = await context.newPage()
  await page.goto('/')

  await expect(page).toHaveURL(/\/de$/)
  await context.close()
})

test('the API is never prefixed', async ({ page }) => {
  // §18.1: the public API is data. A feed or an endpoint that changed shape by locale would be a different feed.
  const response = await page.request.get('/api/v1/sources')

  expect(response.status()).toBe(200)
})

test('an app page under the second locale still resolves its bundle id', async ({ page }) => {
  // The dots in a bundle id are what the proxy matcher nearly excluded; under a prefix they go through a second
  // path, so the case is worth holding in both.
  await page.goto('/de/apps/com.rileytestut.Delta')

  await expect(page.getByRole('heading', { level: 1, name: /Delta/ })).toBeVisible()
})
