import { expect, type Locator, type Page, test } from '@playwright/test'
import { DEVICE_CLASSES, type DeviceScreen } from './support/device-classes'
import { deviceQueries } from './support/stylesheet'

/**
 * Which chrome a page is drawn in, on each class of device and in both schemes.
 *
 * `storefront.spec.ts` proves no page overflows sideways; this proves the page is the right shape once it fits. All three
 * chromes are in the markup and CSS shows one (redesign §4.1), so what fails here fails silently: an iPad with the
 * sidebar and the tab bar, or a phone on its side, wide enough for both, with neither.
 */
const SCHEMES = ['light', 'dark'] as const

const SIDEBAR = '[data-slot="storefront-sidebar"]'
const PHONE_BAR = '[data-slot="tab-bar"][data-placement="bottom"]'
const TABLET_BAR = '[data-slot="tab-bar"][data-placement="top"]'

/**
 * The tab bar that stays. The layout's takes the place of the page's once the page is idle, and what is found in the first
 * and measured then may be gone in between.
 */
async function lastingBar(page: Page, bar: string = PHONE_BAR): Promise<Locator> {
  const lasting = page.locator(`${bar}:not([data-slot$="-chrome"] *)`)
  await lasting.waitFor()

  return lasting
}
const CHROMES = { phone: PHONE_BAR, tablet: TABLET_BAR, desktop: SIDEBAR }
const DRAWER = '[data-slot="drawer-popup"]'
const DIALOG = '[data-slot="dialog-content"]'

/** The hub's pages and a source's, so a chrome that is right in one and missing in the other is caught. */
const ROUTES = [
  '/',
  '/news/stix/delta-1-7',
  '/nowhere/at/all',
  '/apps',
  '/sources/stix',
  '/sources/stix/apps',
  '/sources/stix/apps/com.rileytestut.Delta',
  '/sources/stix/apps/com.rileytestut.Delta/versions',
  '/sources/stix/news'
]

/** Put on the page by the test that asks for it. */
declare function paint(what: string | HTMLImageElement): number[]

async function settle(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 900 })
  // The dialog's shape is a media query read by a hook, so the switch happens on a client re-render rather than in the
  // stylesheet. Waiting for the frame after the resize is what stops this racing that render.
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve(null))))
}

/** The page is on the device it was asked for, or an emulation that silently failed would pass for one that worked. */
async function expectDevice(page: Page, screen: DeviceScreen, browserName: string): Promise<void> {
  const isCoarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches)
  test.skip(
    browserName === 'webkit' && screen.hasTouch && !isCoarse,
    "Playwright's WebKit cannot report pointer: coarse under isMobile"
  )

  expect(isCoarse).toBe(screen.hasTouch)
  expect(await page.evaluate((query) => matchMedia(query).matches, deviceQueries()[screen.is])).toBe(true)
}

for (const screen of DEVICE_CLASSES) {
  test.describe(`on a ${screen.name}`, () => {
    test.use({ viewport: screen.viewport, hasTouch: screen.hasTouch, isMobile: screen.isMobile })

    for (const scheme of SCHEMES) {
      test(`exactly one navigation is on screen, the ${screen.is}'s, in ${scheme}`, async ({ page, browserName }) => {
        await page.emulateMedia({ colorScheme: scheme })

        for (const route of ROUTES) {
          await page.goto(route)
          await expectDevice(page, screen, browserName)

          for (const [name, selector] of Object.entries(CHROMES)) {
            await expect(page.locator(selector), `${name}'s chrome on ${route}`).toBeVisible({
              visible: name === screen.is
            })
          }
        }
      })
    }

    test('nothing the bars float over is hidden for good', async ({ page, browserName }) => {
      await page.goto('/')
      await expectDevice(page, screen, browserName)

      const title = await page.getByRole('heading', { level: 1 }).boundingBox()
      if (screen.is === 'tablet') {
        const bar = await (await lastingBar(page, TABLET_BAR)).boundingBox()
        expect(title!.y).toBeGreaterThanOrEqual(bar!.y + bar!.height)
      }
      expect(title!.y).toBeGreaterThanOrEqual(0)

      if (screen.is === 'phone') {
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
        const bar = await (await lastingBar(page)).boundingBox()
        const last = await page
          .locator('main > :last-child')
          .evaluate((element) => element.getBoundingClientRect().bottom)
        expect(last).toBeLessThanOrEqual(bar!.y)
      }
    })
  })
}

/**
 * German on the narrowest phone still in use, where "Quellen" has 50px to stand in. A label that does not fit is not
 * wider than the page: it is cut, or it takes a second line and leaves the bar.
 */
test.describe('on a 320px phone', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true })

  test('the tab bar and the store switcher fit German at 320 px', async ({ page }) => {
    await page.goto('/de')
    const bar = await lastingBar(page)

    const labels = await bar.locator('[data-slot="tab-bar-tab"]').evaluateAll((tabs) =>
      tabs.map((tab) => {
        const label = tab.querySelector('[data-slot="tab-bar-label"]') as HTMLElement
        const words = document.createRange()
        words.selectNodeContents(label)
        return {
          word: label.textContent,
          isInside: words.getBoundingClientRect().width <= tab.clientWidth,
          lines: Math.round(label.offsetHeight / Number.parseFloat(getComputedStyle(label).lineHeight))
        }
      })
    )
    expect(labels).toEqual(['Heute', 'Apps', 'Spiele', 'Quellen'].map((word) => ({ word, isInside: true, lines: 1 })))

    // The title keeps its line, and the pill is the one to give way.
    const pill = page.getByRole('main').getByRole('button', { name: 'Store: Alle Stores' })
    const title = page.getByRole('heading', { level: 1, name: 'Heute' })
    expect(
      await title.evaluate((h1) =>
        Math.round(h1.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(h1).lineHeight))
      )
    ).toBe(1)

    for (const control of [bar, pill]) {
      const box = await control.boundingBox()
      expect(box!.x).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width).toBeLessThanOrEqual(320)
    }
  })
})

/** The words of the other languages, each on one line of its tab, and the title beside the store's pill. */
test.describe('in the other languages, on a 320px phone', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true })

  for (const language of ['el', 'es', 'fr', 'pt-BR']) {
    test(`the tab bar and the title fit in ${language}`, async ({ page }) => {
      await page.goto(`/${language}`)
      await lastingBar(page)
      const words = await page.locator(`${PHONE_BAR} [data-slot="tab-bar-label"], main h1`).evaluateAll((elements) =>
        elements.map((element) => {
          const range = document.createRange()
          range.selectNodeContents(element)
          return {
            word: element.textContent,
            // Not `clientWidth`, which is whole pixels, and a title is as wide as its words.
            isInside:
              range.getBoundingClientRect().width <= (element.closest('a') ?? element).getBoundingClientRect().width,
            lines: Math.round(element.clientHeight / Number.parseFloat(getComputedStyle(element).lineHeight))
          }
        })
      )

      expect(words).toHaveLength(5)
      expect(words.filter((word) => !word.isInside || word.lines !== 1)).toEqual([])
    })
  }
})

/** "Dienstprogramme" is wider than the room the pill leaves it on a narrow phone, even once the pill has no name. */
test.describe("a page's title and the store pill", () => {
  test.use({ hasTouch: true, isMobile: true })

  for (const language of ['', '/de', '/el', '/es', '/fr', '/pt-BR']) {
    test(`stand side by side on a phone, at ${language}/`, async ({ page }) => {
      const under: string[] = []
      for (const path of [
        '',
        '/apps',
        '/sources',
        '/catalogue',
        '/games',
        '/games/emulators',
        '/categories/utilities'
      ]) {
        await page.goto(`${language}${path}` || '/')
        for (const width of [320, 375, 390]) {
          await page.setViewportSize({ width, height: 700 })
          const gap = await page.locator('[data-slot="page-title-row"]').evaluate((row) => {
            const words = document.createRange()
            words.selectNodeContents(row.querySelector('h1') as HTMLElement)
            const pill = row.querySelector('[data-slot="store-picker-button"]') as HTMLElement
            return pill.getBoundingClientRect().left - words.getBoundingClientRect().right
          })
          if (gap < 8) {
            under.push(`${path} at ${width}: ${Math.round(gap)}px`)
          }
        }
      }

      expect(under).toEqual([])
    })
  }
})

/** An iPhone's first accessibility size, in German on the narrowest phone: the bar has to be the one iOS would draw. */
test.describe('with much larger text', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true })

  test('the tab bar keeps its size and its words, and the page still clears it', async ({ page }) => {
    await page.goto('/de')
    const bar = await lastingBar(page)
    const before = await bar.boundingBox()
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '28px'
    })

    expect(await bar.boundingBox()).toEqual(before)
    const fits = await bar.locator('[data-slot="tab-bar-tab"]').evaluateAll((tabs) =>
      tabs.map((tab) => {
        const words = document.createRange()
        words.selectNodeContents(tab.querySelector('[data-slot="tab-bar-label"]') as HTMLElement)
        return words.getBoundingClientRect().width <= tab.clientWidth
      })
    )
    expect(fits).toEqual([true, true, true, true])

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    const last = await page.locator('main > :last-child').evaluate((element) => element.getBoundingClientRect().bottom)
    expect(last).toBeLessThanOrEqual(before!.y)
  })
})

test('nothing the tab bar paints is cut by the foot of the screen', async ({ page }) => {
  await settle(page, 390)
  await page.goto('/')
  const bar = await lastingBar(page)
  const room = await bar.evaluate((nav) => window.innerHeight - nav.getBoundingClientRect().bottom)

  for (const slot of ['tab-bar-tabs', 'tab-bar-search']) {
    // How far each shadow reaches under its box: its offset down, its blur and its spread. A rim is inside.
    const reach = await bar.locator(`[data-slot="${slot}"]`).evaluate((element) =>
      Math.max(
        ...getComputedStyle(element)
          .boxShadow.split(/,(?![^(]*\))/)
          .filter((shadow) => !shadow.includes('inset'))
          .map((shadow) => {
            const lengths = [...shadow.replaceAll(/\([^)]*\)/g, '').matchAll(/-?[\d.]+(?=px)/g)].map(Number)
            return (lengths[1] ?? 0) + (lengths[2] ?? 0) + (lengths[3] ?? 0)
          })
      )
    )
    expect(reach, slot).toBeGreaterThan(0)
    expect(reach, slot).toBeLessThanOrEqual(room)
  }
})

test('a pill beside a long title drops its name before the title takes a second line', async ({ page }) => {
  await settle(page, 390)
  const pill = page.getByRole('main').getByRole('button', { name: 'Store: Every store' })
  const name = pill.getByText('Every store')

  await page.goto('/')
  await expect(name).toBeVisible()

  await page.goto('/categories/utilities')
  await page.getByRole('heading', { level: 1 }).evaluate((h1) => {
    h1.textContent = 'Photo and Video'
  })
  await expect(name).toBeHidden()
  await expect(pill).toBeVisible()
  const lines = await page
    .getByRole('heading', { level: 1 })
    .evaluate((h1) =>
      Math.round(h1.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(h1).lineHeight))
    )
  expect(lines).toBe(1)
})

test('a sheet is a drawer on a phone', async ({ page }) => {
  await settle(page, 375)
  await page.goto('/apps')
  await page.getByRole('main').getByRole('button', { name: 'Store: Every store' }).click()

  await expect(page.locator(DRAWER)).toBeVisible()
  await expect(page.locator(DIALOG)).toHaveCount(0)
})

test('a sheet is a centred dialog on a tablet, where a drawer would be wrong', async ({ page }) => {
  // 768px is an iPad in portrait, and the registry's hook would put a phone drawer here. §8.2 records why
  // this project replaced it, so this is the test that keeps the replacement.
  await settle(page, 768)
  await page.goto('/apps')
  await page.getByRole('main').getByRole('button', { name: 'Store: Every store' }).click()

  await expect(page.locator(DIALOG)).toBeVisible()
  await expect(page.locator(DRAWER)).toHaveCount(0)
})

test('a sheet is a centred dialog on a desktop', async ({ page }) => {
  await settle(page, 1280)
  await page.goto('/sources/stix')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()

  await expect(page.locator(DIALOG)).toBeVisible()
  await expect(page.locator(DRAWER)).toHaveCount(0)
})

test('the reading order on a phone is the skip link, then the page, then the tab bar', async ({ page }) => {
  // Document order rather than a `Tab` press. WebKit does not move focus to links on Tab unless the reader has
  // turned that on in Safari's settings, so a keypress here would assert a browser preference; what the layout
  // actually promises is an ordering, and an ordering is the same in both engines.
  await settle(page, 375)
  await page.goto('/sources/stix')

  const order = await page.evaluate((selector) => {
    const focusable = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
    // What is on screen: the other two chromes are in the markup and in nobody's reading order.
    const shown = [...document.body.querySelectorAll<HTMLElement>(focusable)].filter(
      (element) => element.checkVisibility() || element.dataset.slot === 'skip-link'
    )
    const place = (element: HTMLElement): string =>
      element.dataset.slot === 'skip-link'
        ? 'skip-link'
        : element.closest('main') !== null
          ? 'page'
          : element.closest(selector) !== null
            ? 'tab-bar'
            : 'elsewhere'
    return shown.map(place).filter((name, index, all) => name !== all[index - 1])
  }, PHONE_BAR)

  expect(order).toEqual(['skip-link', 'page', 'tab-bar'])

  // And it stops being screen-reader-only once it has focus, or it is a link nobody can see they have reached.
  await page.locator('[data-slot="skip-link"]').focus()
  const box = await page.locator('[data-slot="skip-link"]').boundingBox()
  expect(box?.width ?? 0).toBeGreaterThan(1)
})

/** The room is wider than the content at the last two, which is where a page that forgets the measure goes wrong. */
for (const width of [1180, 1440, 1920, 2560]) {
  test(`every shelf reaches both edges of the page at ${String(width)}, and nothing on the way clips it`, async ({
    page
  }) => {
    // The seed's pictures are at no address that answers, and an app's preview goes when all of its are broken.
    await page.route(/_next\/image|\.(png|jpe?g|webp)$/, (route) =>
      route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'
      })
    )
    await settle(page, width)

    for (const route of ['/', '/apps', '/games', '/sources/stix', '/sources/stix/apps/com.rileytestut.Delta']) {
      await page.goto(route)
      const strips = await page.getByRole('main').evaluate((main) => {
        const room = main.getBoundingClientRect()
        const isShort = (box: DOMRect): boolean => box.left > room.left + 1 || box.right < room.right - 1

        return [...main.querySelectorAll('[data-slot="shelf-list"]')].map((strip) => {
          const clips: Element[] = []
          for (let around = strip.parentElement; around !== null && around !== main; around = around.parentElement) {
            const style = getComputedStyle(around)
            if (
              (style.overflowX !== 'visible' || style.contentVisibility === 'auto') &&
              isShort(around.getBoundingClientRect())
            ) {
              clips.push(around)
            }
          }
          const box = strip.getBoundingClientRect()

          return {
            left: Math.round(box.left - room.left),
            right: Math.round(box.right - room.right),
            clips: clips.length
          }
        })
      })

      expect(strips.length, route).toBeGreaterThan(0)
      expect(strips, route).toEqual(strips.map(() => ({ left: 0, right: 0, clips: 0 })))
    }
  })
}

/**
 * Behind an iPhone's clock Safari paints the body's colour while the page is at its top, so that has to be the colour the
 * page starts with. No browser here draws the strip itself: this compares the two colours that have to meet.
 */
test.describe('above the page, on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  const bodyColour = (page: Page) => page.evaluate(() => paint(getComputedStyle(document.body).backgroundColor))

  /** The middle of the page's first row, as it is painted. */
  async function firstRow(page: Page): Promise<number[]> {
    const shot = await page.screenshot({ clip: { x: 0, y: 0, width: 390, height: 1 } })
    return page.evaluate(
      async (source) => {
        const picture = new Image()
        picture.src = source
        await picture.decode()
        return paint(picture)
      },
      `data:image/png;base64,${shot.toString('base64')}`
    )
  }

  const apart = (a: number[], b: number[]): number =>
    Math.max(...a.map((channel, index) => Math.abs(channel - (b[index] ?? 0))))

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      // One pixel of a colour or of the middle of a picture, in sRGB.
      Object.assign(window, {
        paint: (what: string | HTMLImageElement): number[] => {
          const context = document.createElement('canvas').getContext('2d')!
          if (typeof what === 'string') {
            context.fillStyle = what
            context.fillRect(0, 0, 1, 1)
          } else {
            context.drawImage(what, -Math.floor(what.width / 2), 0)
          }
          return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3)
        }
      })
    })
  })

  for (const scheme of SCHEMES) {
    test(`the body is the colour the page starts with, and then the page's ground, in ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      const ground = scheme === 'light' ? [245, 245, 247] : [0, 0, 0]

      for (const start of [
        { route: '/sources/stix/apps/com.rileytestut.Delta', within: 2, isTinted: true },
        { route: '/sources/stix', within: 2, isTinted: true },
        // The picture's own light is a guess here, and the veil takes most of the difference away.
        { route: '/games', within: 24, isTinted: true },
        { route: '/', within: 2, isTinted: false },
        { route: '/sources', within: 2, isTinted: false }
      ]) {
        await page.goto(start.route)
        test.skip(
          !(await page.evaluate(() => CSS.supports('animation-timeline: scroll()'))),
          'Without a scroll timeline the body stays on the ground'
        )

        // A header is brought to the body's colour in Safari alone.
        await expect(page.locator('[data-slot="hero-edge"]:visible')).toHaveCount(0)
        await page.addStyleTag({ content: '[data-slot="hero-edge"] { display: block !important }' })

        const top = await bodyColour(page)
        expect(apart(top, await firstRow(page)), start.route).toBeLessThanOrEqual(start.within)
        expect(apart(top, ground) > 8, start.route).toBe(start.isTinted)

        await page.evaluate(() => window.scrollTo(0, 400))
        await expect
          .poll(async () => apart(await bodyColour(page), ground), { message: start.route })
          .toBeLessThanOrEqual(1)
      }
    })
  }

  test('a page that ends before its header has left is on its ground by then', async ({ page }) => {
    await page.goto('/sources/stix')
    test.skip(
      !(await page.evaluate(() => CSS.supports('animation-timeline: scroll()'))),
      'Without a scroll timeline the body stays on the ground'
    )
    // As tall a screen as leaves the page 150px to scroll.
    const height = await page.evaluate(() => document.documentElement.scrollHeight)
    await page.setViewportSize({ width: 390, height: height - 150 })
    const room = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
    expect(room).toBeGreaterThan(50)
    expect(room).toBeLessThan(250)
    expect(apart(await bodyColour(page), [245, 245, 247])).toBeGreaterThan(8)

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))

    await expect.poll(async () => apart(await bodyColour(page), [245, 245, 247])).toBeLessThanOrEqual(1)
  })

  test('the colour follows a reader from page to page, and stays with none of them', async ({ page }) => {
    // A tab that was left stays in the page with its colour switched off (`page-top.tsx`).
    const colour = page.locator('style[data-slot="page-top"]:not([media="not all"])')
    await page.goto('/games')
    await expect(colour).toHaveCount(1)
    await page.locator(PHONE_BAR).getByRole('link', { name: 'Sources' }).tap()
    await expect(page).toHaveURL(/\/sources$/)

    await expect(colour).toHaveCount(0)
  })
})
