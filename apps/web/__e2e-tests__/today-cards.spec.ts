import { expect, type Locator, type Page, test } from '@playwright/test'

/** Today's feature on every width of an iPad, and the icon that stands for a news card's picture. */
const IPAD_WIDTHS = [744, 820, 834, 1024, 1180]
const PHONE = { width: 393, height: 852 }
const DESKTOP = { width: 1440, height: 900 }

/** As long as a German headline gets, with a word that is half a line by itself. */
const LONG = 'Delta 1.7 bringt Nintendo DS, neue Steuerelemente und die Synchronisierung deiner Speicherstände'

const isWhole = (words: Locator): Promise<boolean> =>
  words.evaluate(
    (element) => element.scrollHeight <= element.clientHeight && element.scrollWidth <= element.clientWidth
  )

async function boxOf(part: Locator) {
  const box = await part.boundingBox()
  if (box === null) {
    throw new Error('It is not on the page.')
  }

  return box
}

test.describe('the feature on an iPad', () => {
  test.use({ hasTouch: true })

  for (const width of IPAD_WIDTHS) {
    test(`says its whole headline and names its app at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 })
      await page.goto('/')
      const card = page.locator('[data-slot="editorial-card"]').first()
      const title = card.locator('[data-slot="editorial-card-title"]')
      const link = title.getByRole('link')

      for (const headline of [await link.textContent(), LONG]) {
        await link.evaluate((element, text) => {
          element.textContent = text
        }, headline)
        expect(await isWhole(title), headline ?? '').toBe(true)
        expect(await isWhole(card.locator('[data-slot="lockup-name"]').first())).toBe(true)
        // Nothing runs out of the card, which would cut it.
        const [outer, words] = [await boxOf(card), await boxOf(card.locator('[data-slot="editorial-card-words"]'))]
        expect(words.y).toBeGreaterThanOrEqual(outer.y - 1)
        expect(words.y + words.height).toBeLessThanOrEqual(outer.y + outer.height + 1)
      }

      const [outer, words] = [await boxOf(card), await boxOf(card.locator('[data-slot="editorial-card-words"]'))]
      const isStacked = outer.width < 900
      expect(Math.round(words.width)).toBeGreaterThanOrEqual(isStacked ? Math.floor(outer.width) - 1 : 340)
    })
  }

  test('leaves no empty box where its picture did not come', async ({ page }) => {
    await page.route('**/news-delta.png', (route) => route.abort())
    await page.setViewportSize({ width: 834, height: 1000 })
    await page.goto('/')
    const card = page.locator('[data-slot="editorial-card"]').first()

    await expect(card.locator('[data-slot="editorial-card-image"]')).toBeHidden()
    expect((await boxOf(card)).height).toBeLessThan(300)
  })
})

const centreOf = async (part: Locator) => {
  const box = await boxOf(part)
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

async function expectCentred(page: Page, ground: Locator): Promise<void> {
  const icon = ground.locator('[data-slot="app-icon"]')
  await icon.scrollIntoViewIfNeeded()
  const [outer, inner] = [await centreOf(ground), await centreOf(icon)]

  expect(Math.abs(outer.x - inner.x)).toBeLessThanOrEqual(1)
  expect(Math.abs(outer.y - inner.y)).toBeLessThanOrEqual(1)
}

for (const [name, viewport] of Object.entries({ phone: PHONE, desktop: DESKTOP })) {
  test.describe(`on a ${name}`, () => {
    test.use({ viewport, hasTouch: name === 'phone' })

    test('an icon that stands for a picture is in the middle of its colour, on a card and in a row', async ({
      page
    }) => {
      await page.goto('/news')
      const card = page.locator('[data-slot="news-card"]', { hasText: 'AltStore PAL is open in France' })
      await expectCentred(page, card.locator('[data-slot="news-card-media"]'))

      await page.goto('/news/stix/delta-1-7')
      const row = page.getByRole('main').getByRole('listitem').filter({ hasText: 'AltStore PAL is open in France' })
      await expectCentred(page, row.locator('[data-slot="story-row-tile"]'))
    })
  })
}
