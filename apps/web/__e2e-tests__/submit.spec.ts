import { expect, test } from '@playwright/test'

/**
 * Submit, against a mocked GitHub (§15's app row).
 *
 * The server Playwright starts is preloaded with an MSW server (`support/msw-preload.ts`) that answers the App's
 * GitHub calls and serves one feed at a public host, so the whole flow runs — the fetcher's DNS guard included —
 * without a socket to GitHub or to a stranger. Three states are asserted at the phone and desktop widths in both
 * schemes: a field error with focus on the field, the duplicate state for a URL the catalogue already carries,
 * and the success state with the pull request link.
 */
const WIDTHS = [
  { name: 'phone', width: 375, height: 800 },
  { name: 'desktop', width: 1280, height: 900 }
] as const

const SCHEMES = ['light', 'dark'] as const

/** The feed the preload serves; its host resolves publicly, which is what lets the real fetcher pass it. */
const FRESH_FEED = 'https://example.com/e2e-source.json'

for (const size of WIDTHS) {
  for (const scheme of SCHEMES) {
    test.describe(`${size.name}, ${scheme}`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: size.width, height: size.height })
        await page.emulateMedia({ colorScheme: scheme })
        // The form is a dialog on the directory (spec §20.8), open when the address says so.
        await page.goto('/sources?submit=true')
        // Typing into a field before React has taken it over is typing into a field react-hook-form is about to
        // reset; the form marks itself once it is the client's, and WebKit gets there later than Chromium.
        await page.locator('form[data-slot="submit-form"][data-hydrated]').waitFor()
      })

      test(`is a ${size.name === 'phone' ? 'sheet' : 'centred dialog'} over the directory, and Escape closes it`, async ({
        page
      }) => {
        await expect(page.getByRole('dialog', { name: 'Submit a source' })).toBeVisible()
        await expect(
          page.locator(size.name === 'phone' ? '[data-slot="drawer-content"]' : '[data-slot="dialog-content"]')
        ).toBeVisible()
        // The directory is still there behind the modal, hidden from assistive technology while it is open.
        await expect(page.getByRole('heading', { level: 1, name: 'Sources', includeHidden: true })).toBeAttached()

        // Opened by address there is nothing to go back to; closing takes `submit` out of the address instead.
        await page.keyboard.press('Escape')

        await expect(page.getByRole('dialog')).toHaveCount(0)
        await expect(page).toHaveURL(/\/sources$/)
      })

      test('its first field has the focus, by a link to it and opened again from the page', async ({ page }) => {
        const dialog = page.getByRole('dialog', { name: 'Submit a source' })
        await expect(dialog.getByLabel('Source URL')).toBeFocused()

        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
        await page.getByRole('link', { name: /Know a source we don’t list/ }).click()
        await expect(dialog.getByLabel('Source URL')).toBeFocused()
      })

      test('an invalid URL gets a field error, and focus moves to the field', async ({ page }) => {
        const url = page.getByLabel('Source URL')
        await url.fill('not a url')
        await page.getByRole('radio', { name: 'I found it' }).click()
        await page.getByRole('button', { name: 'Submit' }).click()

        await expect(url).toHaveAttribute('aria-invalid', 'true')
        await expect(url).toBeFocused()
        // In the form: UI SDK has an alert of its own on the page, for what a screen reader is told, and empties it again.
        await expect(page.getByRole('dialog').getByRole('alert')).toContainText(/HTTPS address/)
      })

      test('a source the catalogue already carries is answered with its page, not an error', async ({ page }) => {
        const response = await page.request.get('/api/v1/sources/stix')
        const body = (await response.json()) as { source: { feedUrl: string } }

        await page.getByLabel('Source URL').fill(body.source.feedUrl)
        await page.getByRole('radio', { name: 'I found it' }).click()
        await page.getByRole('button', { name: 'Submit' }).click()

        const link = page.getByRole('link', { name: /already on AltShelf/i })
        await expect(link).toBeVisible()
        await expect(link).toHaveAttribute('href', /\/sources\/stix$/)
      })

      test('a fresh source opens a pull request and shows the link to follow', async ({ page }) => {
        await page.getByLabel('Source URL').fill(FRESH_FEED)
        await page.getByLabel('GitHub username').fill('octocat')
        await page.getByRole('radio', { name: 'I publish it' }).click()
        await page.getByLabel('Notes').fill('An end-to-end submission.')
        await page.getByRole('button', { name: 'Submit' }).click()

        // A real fetch of the feed through the DNS guard plus the App's round trips to GitHub is slower than a click;
        // on this machine the resolver alone can take five seconds. Fifteen is the flow's budget, not its habit.
        const link = page.getByRole('link', { name: /follow the review/i })
        await expect(link).toBeVisible({ timeout: 15_000 })
        await expect(link).toHaveAttribute('href', /\/pull\/\d+$/)
        await expect(page.getByRole('button', { name: 'Submit' })).toHaveCount(0)
      })
    })
  }
}

test('the directory’s card opens the dialog through the address, the back button closes it, and /submit lands there too', async ({
  page
}) => {
  await page.goto('/sources')
  await page.getByRole('link', { name: /Know a source we don’t list/ }).click()

  await expect(page).toHaveURL(/\/sources\?submit=true$/)
  await expect(page.getByRole('dialog', { name: 'Submit a source' })).toBeVisible()

  // The entry was pushed, so back is the directory without the dialog.
  await page.goBack()
  await expect(page).toHaveURL(/\/sources$/)
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await page.goto('/submit')
  await expect(page).toHaveURL(/\/sources\?submit=true$/)
  await expect(page.getByRole('dialog', { name: 'Submit a source' })).toBeVisible()
})
