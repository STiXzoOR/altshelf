import { expect, test } from '@playwright/test'

/**
 * What a browser tab, a Home Screen and an installer read from the head.
 *
 * Next writes these tags from files and exports whose names it recognises, so a renamed file takes its tag away and
 * nothing fails but this.
 */
test('the head carries the icons, the colour of the bars and the whole screen', async ({ page }) => {
  await page.goto('/')

  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveCount(1)
  // Next adds a hash of the file as a query.
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', /^\/apple-icon\.png(\?|$)/)
  await expect(page.locator('meta[name="theme-color"][media="(prefers-color-scheme: dark)"]')).toHaveAttribute(
    'content',
    '#000000'
  )
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /viewport-fit=cover/)
})

test('every icon the manifest lists is there', async ({ request }) => {
  const manifest = await request.get('/manifest.webmanifest')
  expect(manifest.status()).toBe(200)

  const body: { icons: { src: string }[] } = await manifest.json()
  expect(body.icons.map((icon) => icon.src)).toEqual([
    '/icons/icon-192.png',
    '/icons/icon-512.png',
    '/icons/maskable-512.png'
  ])

  for (const icon of body.icons) {
    const response = await request.get(icon.src)
    expect(response.status(), icon.src).toBe(200)
    expect(response.headers()['content-type'], icon.src).toBe('image/png')
  }
})
