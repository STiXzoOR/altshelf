import { expect, test } from '@playwright/test'
import { roomStyles } from './support/stylesheet'

/**
 * Edge to edge at every width (redesign, amended 2026-12-23), measured on a page made of nothing but the room: a
 * header that floods, a title in the gutter and a shelf that bleeds.
 *
 * What has to hold is that three things agree. The colour reaches both edges of the screen, under the sidebar too. The
 * shelf reaches the edge its reader scrolls towards. And the words on the header, the title and the shelf's first card
 * all start on one line, which is what goes wrong when one of them counts the spare room twice.
 */
interface Screen {
  width: number
  touch: boolean
  /** The room the desktop's sidebar takes. */
  dock: number
  /** Where the content starts, from the screen's own edge: the dock, the spare room and the gutter. */
  start: number
}

const SCREENS: Screen[] = [
  { width: 390, touch: true, dock: 0, start: 20 },
  { width: 820, touch: true, dock: 0, start: 28 },
  { width: 1376, touch: true, dock: 0, start: 98 },
  { width: 1440, touch: false, dock: 260, start: 300 },
  { width: 1674, touch: false, dock: 260, start: 337 },
  { width: 1920, touch: false, dock: 260, start: 460 },
  { width: 2560, touch: false, dock: 260, start: 780 }
]

const PAGE = `<!doctype html>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  ${roomStyles()}
  body { margin: 0; }
  main { max-width: var(--measure); margin-inline: auto; }
  .page { padding-left: var(--dock); overflow-x: clip; }
  .gutter { padding-inline: var(--gutter); }
  .shelf { display: flex; gap: 16px; overflow-x: auto; }
  .shelf > div { flex: none; width: 300px; height: 80px; }
</style>
<div class="page">
  <main>
    <header class="flood" data-testid="header"><div class="gutter"><p data-testid="words">Delta</p></div></header>
    <section class="gutter">
      <h2 data-testid="title">Apps</h2>
      <div class="bleed shelf" data-testid="shelf">${'<div data-testid="card"></div>'.repeat(12)}</div>
    </section>
  </main>
</div>`

for (const screen of SCREENS) {
  test(`a header and a shelf reach the edges at ${screen.width}`, async ({ browser, browserName }) => {
    const context = await browser.newContext({
      viewport: { width: screen.width, height: 900 },
      hasTouch: screen.touch,
      isMobile: screen.touch
    })
    const page = await context.newPage()
    await page.setContent(PAGE)

    const isCoarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches)
    test.skip(
      browserName === 'webkit' && screen.touch && !isCoarse,
      "Playwright's WebKit cannot report pointer: coarse under isMobile"
    )

    const edges = (testId: string) =>
      page
        .getByTestId(testId)
        .first()
        .evaluate((element) => {
          const box = element.getBoundingClientRect()
          return { left: box.left, right: box.right }
        })

    const header = await edges('header')
    expect(header.left).toBeCloseTo(0, 0)
    expect(header.right).toBeCloseTo(screen.width, 0)

    const shelf = await edges('shelf')
    expect(shelf.left).toBeCloseTo(screen.dock, 0)
    expect(shelf.right).toBeCloseTo(screen.width, 0)

    for (const testId of ['words', 'title', 'card']) {
      expect((await edges(testId)).left, testId).toBeCloseTo(screen.start, 0)
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(screen.width)
    await context.close()
  })
}
