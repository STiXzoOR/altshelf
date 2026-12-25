import { expect, type Locator, type Page, test } from '@playwright/test'
import { DEVICE_CLASSES, type DeviceScreen } from './support/device-classes'
import { auditGlass, type GlassFinding } from './support/glass-audit'
import type { DeviceClass } from './support/stylesheet'

/**
 * Glass frosts what is really behind it (redesign §4.2). A pane inside an element the browser draws on its own frosts
 * that element and nothing else, and then it is a sharp tint over the page. No class name shows that, and an eye misses
 * it, so this asks the pixels.
 *
 * And only what floats over a page that moves may frost at all: a phone makes every pane again for each frame of a scroll.
 * `FLOATING` names those. Glass that stands still on its ground has the same fill, rim and shadow and no filter, and one
 * that gets a filter again fails here.
 *
 * To put a page under it, add a view.
 */
test.skip(({ browserName }) => browserName !== 'chromium', 'WebKit does not paint backdrop-filter in screenshots')

const FROSTED = 0.9
const SCHEMES = ['light', 'dark'] as const

/** The slots whose glass may frost: the bars, what opens over the page, and a shelf's paddles, which cards pass under. */
const FLOATING = [
  'tab-bar-tabs',
  'tab-bar-search',
  'sidebar-panel-toggle',
  'storefront-sidebar',
  'product-bar',
  'shelf-arrow',
  'offline-banner-capsule',
  'toast',
  'sidebar-panel',
  'drawer-popup',
  'dialog-content',
  'alert-dialog-content',
  'popover-content',
  'store-menu',
  'autocomplete-content'
]

interface GlassView {
  name: string
  path: string
  /** Every device, unless it says. */
  on?: readonly DeviceClass[]
  /** What the reader does first. */
  open?: (page: Page, screen: DeviceScreen) => Promise<void>
  /** Panes that must be among those measured, so that a view that opened nothing does not pass. */
  has: Partial<Record<DeviceClass, readonly string[]>>
  /**
   * Panes that may go unjudged, by slot: something lies over them, or they have a mask. Any other that does fails, since a
   * link stretched over a pane covers it as well as a bar does. `any` is for what is under an open layer.
   */
  excuses?: readonly string[] | 'any'
}

const BARS = {
  phone: ['tab-bar-tabs', 'tab-bar-search'],
  tablet: ['tab-bar-tabs', 'tab-bar-search', 'sidebar-panel-toggle'],
  desktop: ['storefront-sidebar']
}

/** Presses until what it opens is there: a press before the page has its scripts opens nothing. */
async function openBy(trigger: Locator, opened: Locator): Promise<void> {
  await expect(async () => {
    if (!(await opened.isVisible())) {
      await trigger.click({ timeout: 2000 })
    }
    await expect(opened).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 20_000 })
}

/** A phone and an iPad have the stores under the pill beside the page's title. */
const openStores = (page: Page) =>
  openBy(
    page.getByRole('main').getByRole('button', { name: 'Store: Every store' }),
    page.getByRole('dialog', { name: 'Get opens' })
  )

const VIEWS: readonly GlassView[] = [
  { name: 'Today', path: '/', has: BARS },
  { name: 'Apps', path: '/apps', has: BARS },
  { name: 'Games', path: '/games', has: BARS },
  { name: 'a category', path: '/categories/utilities', has: BARS },
  { name: 'Sources', path: '/sources', has: BARS },
  { name: 'Search', path: '/search', has: BARS },
  { name: 'News', path: '/news', has: BARS },
  { name: 'a story', path: '/news/stix/delta-1-7', has: BARS },
  { name: 'a page that is not there', path: '/nothing-here', has: BARS },
  { name: 'an app', path: '/apps/com.rileytestut.Delta', has: BARS },
  { name: 'a source', path: '/sources/stix', has: BARS },
  {
    name: 'the product bar',
    path: '/apps/com.rileytestut.Delta',
    on: ['phone'],
    open: async (page) => {
      // The seed's screenshots are at addresses that do not answer. The shelf goes once they have failed, and the page is
      // then shorter, with the reader further up.
      await expect(page.locator('[data-slot="screenshots"]')).toBeHidden()
      await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' }))
      await expect(page.locator('[data-slot="product-bar"]')).toBeVisible()
    },
    has: { phone: ['product-bar'] }
  },
  {
    name: 'a shelf with its paddles',
    path: '/',
    on: ['desktop'],
    open: async (page) => {
      const shelf = page.locator('[data-slot="shelf"]').filter({ has: page.locator('[data-direction="next"]:enabled') })
      // The focus and not the pointer, which would be over something else once the page has scrolled.
      await shelf.first().locator('[data-slot="shelf-list"]').focus()
      await expect(shelf.first().locator('[data-direction="next"]')).toBeVisible()
    },
    has: { desktop: ['shelf-arrow'] }
  },
  {
    name: 'a toast',
    path: '/sources/stix',
    open: async (page) => {
      await page.evaluate(() => {
        // A clipboard that says yes, on any browser.
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => undefined } })
      })
      const toast = page.locator('[data-slot="toast"]')
      await openBy(page.getByRole('main').getByRole('button', { name: 'Copy link' }).first(), toast)
      // A pointer on it, which keeps it for as long as it is looked at.
      await toast.dispatchEvent('pointerenter', { pointerType: 'mouse' })
    },
    has: { phone: ['toast'], tablet: ['toast'], desktop: ['toast'] }
  },
  {
    name: 'the sidebar’s panel',
    path: '/',
    on: ['tablet'],
    open: (page) =>
      openBy(page.getByRole('button', { name: 'Show sidebar' }), page.getByRole('dialog', { name: 'Sidebar' })),
    has: { tablet: ['sidebar-panel'] },
    excuses: 'any'
  },
  {
    name: 'the store menu',
    path: '/',
    open: async (page, screen) => {
      await (screen.is === 'desktop'
        ? openBy(page.locator('[data-slot="store-menu-trigger"]'), page.getByRole('menu'))
        : openStores(page))
    },
    has: { phone: ['drawer-popup'], tablet: ['dialog-content'], desktop: ['store-menu'] },
    excuses: 'any'
  },
  {
    name: 'the settings',
    path: '/',
    open: async (page, screen) => {
      const settings = page.getByRole('dialog', { name: 'Settings' })
      if (screen.is === 'desktop') {
        await openBy(page.locator('[data-slot="sidebar-settings-row"]'), settings)
      } else {
        await openStores(page)
        await openBy(
          page.getByRole('dialog', { name: 'Get opens' }).getByRole('button', { name: 'Settings' }),
          settings
        )
      }
    },
    has: { phone: ['drawer-popup'], tablet: ['dialog-content'], desktop: ['dialog-content'] },
    excuses: 'any'
  },
  {
    name: 'the suggestions',
    path: '/',
    on: ['tablet', 'desktop'],
    open: async (page, screen) => {
      if (screen.is === 'tablet') {
        await openBy(page.getByRole('button', { name: 'Show sidebar' }), page.getByRole('dialog', { name: 'Sidebar' }))
      }
      const form = page.locator('[data-slot="sidebar-search"]:visible')
      await expect(form).toHaveAttribute('data-hydrated', 'true')
      await form.locator('input').focus()
      // The field that suggests replaces the plain one, and takes the focus from it.
      const field = form.getByRole('combobox')
      await expect(field).toBeFocused()
      await field.pressSequentially('emu')
      await expect(page.getByRole('option').first()).toBeVisible()
    },
    has: { tablet: ['autocomplete-content'], desktop: ['autocomplete-content'] },
    excuses: 'any'
  },
  {
    name: 'Get',
    path: '/apps/com.rileytestut.Delta',
    open: async (page) => {
      await openBy(
        page.locator('[data-slot="hero"]').getByRole('button', { name: 'Get Delta' }),
        page.getByRole('dialog', { name: /^Get Delta/ })
      )
    },
    has: { phone: ['drawer-popup'], tablet: ['popover-content'], desktop: ['popover-content'] },
    excuses: 'any'
  }
]

/** The slot a finding is about: its selector ends with the pane, and starts with what is around it. */
const slotOf = (finding: GlassFinding) => finding.selector.split(' [data-slot=').at(-1) ?? finding.selector

const unexpected = (findings: readonly GlassFinding[], excuses: GlassView['excuses'] = []) =>
  excuses === 'any'
    ? []
    : findings.filter(
        (finding) => finding.excused !== undefined && !excuses.some((slot) => slotOf(finding).includes(`"${slot}"`))
      )

/** What frosts and doesn't float. */
const still = (findings: readonly GlassFinding[]) =>
  findings.map(slotOf).filter((slot) => !FLOATING.some((name) => slot.includes(`"${name}"`)))

const sharp = (findings: readonly GlassFinding[]) =>
  findings.filter((finding) => finding.excused === undefined && finding.agreement < FROSTED)

for (const screen of DEVICE_CLASSES.filter((device) => device.name === device.is)) {
  test.describe(`on a ${screen.name}`, () => {
    test.use({ viewport: screen.viewport, hasTouch: screen.hasTouch, isMobile: screen.isMobile })

    for (const scheme of SCHEMES) {
      for (const view of VIEWS.filter((candidate) => candidate.on?.includes(screen.is) ?? true)) {
        test(`${view.name} has a frost only on what floats, and it frosts the page, in ${scheme}`, async ({ page }) => {
          await page.emulateMedia({ colorScheme: scheme })
          await page.goto(view.path, { waitUntil: 'load' })
          await view.open?.(page, screen)

          const findings = await auditGlass(page)
          const measured = findings
            .filter((finding) => finding.excused === undefined)
            .map((finding) => finding.selector)
          for (const slot of view.has[screen.is] ?? []) {
            expect(measured, `${slot} was measured`).toContainEqual(expect.stringContaining(`[data-slot="${slot}"]`))
          }
          expect(still(findings), 'only what floats over the page has a filter').toEqual([])
          expect(sharp(findings)).toEqual([])
          expect(unexpected(findings, view.excuses), 'every pane left unjudged is one the view names').toEqual([])
        })
      }
    }
  })
}

/**
 * The measure itself, on panes whose answer is known. Each way of putting the frost out is one the redesign's four rules
 * name, and the audit is worth nothing if it passes one.
 */
test.describe('the audit', () => {
  const PANE =
    'position:absolute;inset:60px;border-radius:20px;backdrop-filter:blur(22px);background:oklch(1 0 0 / 0.5)'
  const pane = (more = '', inside = 'Words') => `<div data-slot="pane" style="${PANE};${more}">${inside}</div>`
  const stripes = 'repeating-linear-gradient(90deg, black 0 9px, white 9px 18px)'

  const measure = async (page: Page, body: string, ground = stripes) => {
    await page.setContent(
      `<body style="margin:0;background:${ground}"><div style="position:relative;width:400px;height:300px">${body}</div></body>`
    )
    return auditGlass(page)
  }

  test('passes a pane over the page, whatever is on it', async ({ page }) => {
    const [finding] = await measure(page, pane('', '<p style="visibility:visible">Words</p>'))

    expect(finding?.selector).toContain('[data-slot="pane"]')
    expect(finding?.excused).toBeUndefined()
    expect(finding?.agreement).toBeGreaterThan(0.99)
  })

  for (const [name, around] of [
    ['opacity', 'opacity:0.99'],
    ['a filter', 'filter:brightness(1)'],
    ['a mask', 'mask-image:linear-gradient(black, black)'],
    ['a clip path', 'clip-path:inset(0)'],
    ['glass', 'backdrop-filter:blur(4px)'],
    ['a view-transition name', 'view-transition-name:bar']
  ] as const) {
    test(`fails a pane inside an element with ${name}`, async ({ page }) => {
      const findings = await measure(page, `<div style="position:absolute;inset:0;${around}">${pane()}</div>`)
      const finding = findings.find((found) => found.selector.includes('"pane"'))

      expect(finding?.excused).toBeUndefined()
      expect(finding?.agreement).toBeLessThan(0.1)
    })
  }

  test('fails one over a middle grey as well, which is nearly its own opposite', async ({ page }) => {
    const [finding] = await measure(
      page,
      `<div style="position:absolute;inset:0;opacity:0.99">${pane()}</div>`,
      'rgb(128 128 128)'
    )

    expect(finding?.agreement).toBeLessThan(FROSTED)
  })

  test('excuses a pane with a mask of its own, and one that something lies over', async ({ page }) => {
    const [masked] = await measure(page, pane('mask-image:linear-gradient(black, transparent)'))
    expect(masked?.excused).toBe('self-masked')

    const [covered] = await measure(page, `${pane()}<div style="position:absolute;inset:100px;background:red"></div>`)
    expect(covered?.excused).toBe('covered')

    // A small one, between any few points of a large pane.
    const [cornered] = await measure(
      page,
      `${pane()}<div style="position:absolute;left:110px;top:95px;width:24px;height:24px;background:red"></div>`
    )
    expect(cornered?.excused).toBe('covered')
  })

  test('fails a pane that goes unjudged and that the view does not name', async ({ page }) => {
    const findings = await measure(page, `${pane()}<a href="/" style="position:absolute;inset:0"></a>`)

    expect(sharp(findings)).toEqual([])
    expect(unexpected(findings)).toHaveLength(1)
    expect(unexpected(findings, ['bar'])).toHaveLength(1)
    expect(unexpected(findings, ['pane'])).toEqual([])
    expect(unexpected(findings, 'any')).toEqual([])
  })

  for (const side of ['before', 'after'] as const) {
    test(`fails glass on ${side === 'before' ? 'a' : 'an'} ::${side}, which it cannot measure`, async ({ page }) => {
      const findings = await measure(
        page,
        `<style>[data-slot="card"]::${side} { content: ''; position: absolute; inset: 60px; backdrop-filter: blur(22px) }</style><div data-slot="card">Words</div>`
      )

      expect(findings).toEqual([{ selector: `[data-slot="card"]::${side}`, agreement: 0 }])
    })
  }

  test('judges a pane that goes on past the edge of the screen', async ({ page }) => {
    const [finding] = await measure(page, pane('right:auto;width:3000px'))

    expect(finding?.excused).toBeUndefined()
    expect(finding?.agreement).toBeGreaterThan(0.99)
  })

  test('leaves the page as it was', async ({ page }) => {
    await measure(page, pane())

    expect(
      await page.locator('[data-slot="pane"]').evaluate((element) => getComputedStyle(element).backdropFilter)
    ).toBe('blur(22px)')
    expect(await page.locator('body').innerHTML()).not.toContain('glass-audit')
  })
})
