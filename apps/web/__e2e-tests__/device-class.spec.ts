import { expect, test } from '@playwright/test'
import { type DeviceClass, deviceQueries } from './support/stylesheet'

/**
 * The three device classes (redesign §4.1), asked of a real browser.
 *
 * The chrome, the dark ground and the type all hang on exactly one of the three matching. Two that match draw two
 * chromes, and none that matches draws no way to navigate at all.
 */
interface Screen {
  width: number
  height: number
  touch: boolean
  expected: DeviceClass
  why: string
}

const SCREENS: Screen[] = [
  { width: 390, height: 844, touch: true, expected: 'phone', why: 'an iPhone' },
  { width: 844, height: 390, touch: true, expected: 'phone', why: 'an iPhone in landscape, which is under 600px tall' },
  { width: 1180, height: 820, touch: true, expected: 'tablet', why: 'an iPad in landscape, whose pointer is a finger' },
  { width: 768, height: 1024, touch: true, expected: 'tablet', why: 'an iPad in portrait' },
  { width: 1440, height: 900, touch: false, expected: 'desktop', why: 'a laptop' },
  { width: 1200, height: 500, touch: false, expected: 'desktop', why: 'a short desktop window' },
  { width: 900, height: 800, touch: false, expected: 'tablet', why: 'a narrow desktop window' },
  { width: 600, height: 800, touch: false, expected: 'phone', why: 'a desktop window as narrow as a phone' }
]

for (const screen of SCREENS) {
  const input = screen.touch ? 'touch' : 'a mouse'

  test(`${screen.width}×${screen.height} with ${input} is a ${screen.expected}: ${screen.why}`, async ({
    browser,
    browserName
  }) => {
    const context = await browser.newContext({
      viewport: { width: screen.width, height: screen.height },
      hasTouch: screen.touch,
      isMobile: screen.touch
    })
    const page = await context.newPage()
    // Without the viewport meta a mobile browser lays the page out 980px wide, whatever the screen is.
    await page.setContent('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">')

    const isCoarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches)
    test.skip(
      browserName === 'webkit' && screen.touch && !isCoarse,
      "Playwright's WebKit cannot report pointer: coarse under isMobile"
    )

    const matches = await page.evaluate(
      (queries) =>
        Object.entries(queries)
          .filter(([, query]) => matchMedia(query).matches)
          .map(([name]) => name),
      deviceQueries()
    )

    expect(matches).toEqual([screen.expected])
    await context.close()
  })
}
