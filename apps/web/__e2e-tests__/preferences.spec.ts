import { expect, type Page, test } from '@playwright/test'

/**
 * The reader's preferences, seen from the outside.
 *
 * Each of them fails in a way a unit test cannot see: the store is a cookie that chooses which copy of a page
 * the reader is given (ADR 0048), the appearance is a class the boot script and next-themes both write, and a
 * dismissed notice has to survive a reload or it is not a preference at all.
 */
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
})

/** Opens the sidebar's "AltShelf for <store>" menu and picks a store. */
async function chooseStore(page: Page, store: string): Promise<void> {
  await page.locator('[data-slot="store-menu-trigger"]').click()
  await page.getByRole('menuitemradio', { name: store, exact: true }).click()
}

test('choosing a store asks the server for the page again, with only what that store can install', async ({ page }) => {
  await page.goto('/sources/stix/apps')

  // By address rather than by name: the seed also lists Delta's pre-release build, whose name contains Delta.
  const clip = page.locator('a[href$="/apps/com.rileytestut.Clip"]')
  const delta = page.locator('a[href$="/apps/com.rileytestut.Delta"]')
  await expect(clip).toBeVisible()
  await expect(delta).toBeVisible()

  // Clip is PAL only and Delta is an `.ipa`, so choosing Classic must leave one of them and drop the other — drop,
  // not hide: the page is re-rendered by the server for the store (ADR 0043). The store is chosen from the
  // sidebar's lockup menu, where apps.apple.com has its platform switcher (§20.5).
  await chooseStore(page, 'Classic')

  await expect(delta).toBeVisible()
  await expect(clip).toHaveCount(0)
  const cookies = await page.context().cookies()
  expect(cookies.find((cookie) => cookie.name === 'altshelf-store')?.value).toBe('classic')
  // Nothing about the store is written into the document any more.
  await expect(page.locator('html')).not.toHaveAttribute('data-store')
})

test('a phone chooses its store from the pill in a page’s title', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('main').getByRole('button', { name: 'Store: Every store' }).click()
  await page.getByRole('dialog', { name: 'Get opens' }).getByText('AltStore Classic', { exact: true }).click()

  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('main').getByRole('button', { name: 'Store: Classic' })).toBeVisible()
  const cookies = await page.context().cookies()
  expect(cookies.find((cookie) => cookie.name === 'altshelf-store')?.value).toBe('classic')
})

test('a store chosen from the settings leaves no sheet behind, and the page it asked for can be used', async ({
  page
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Store: Every store' }).click()
  await page.getByRole('dialog', { name: 'Get opens' }).getByText('AltStore Classic', { exact: true }).click()

  await expect(page.locator('[data-slot="store-menu-trigger"]')).toContainText('Classic')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  // Nothing inert, nothing locked: the page takes a press.
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Sources' }).click()
  await expect(page).toHaveURL(/\/sources$/)
})

/** Get with a store chosen goes straight to it. No store is installed on any machine that runs this. */
test.describe('Get with a store chosen', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  const STORES = [
    {
      id: 'classic',
      name: 'AltStore Classic',
      // Not STiX's, which has a PAL app in it: Classic refuses such a source.
      link: 'altstore-classic://source?url=https%3A%2F%2Fdelta.example%2Fapps.json'
    },
    { id: 'feather', name: 'Feather', link: 'feather://install/https://stix.example/delta.ipa' }
  ] as const

  for (const store of STORES) {
    test(`opens ${store.name} from a row, and says so`, async ({ page, context, baseURL, browserName }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await context.addCookies([{ name: 'altshelf-store', value: store.id, url: baseURL! }])
      const asked: string[] = []
      page.on('request', (request) => asked.push(request.url()))
      await page.goto('/')
      await page.getByRole('main').getByRole('button', { name: 'Get Delta', exact: true }).first().tap()

      await expect(page.locator('[data-slot="toast"]')).toContainText(`Opening ${store.name}…`)
      await expect(page.getByRole('dialog')).toHaveCount(0)
      // Chromium tells of an address it hands to another app. WebKit says nothing of it.
      if (browserName === 'chromium') {
        await expect.poll(() => asked).toContain(store.link)
      }
    })
  }

  test('an app that store cannot install offers the one that can', async ({ page, context, baseURL, browserName }) => {
    await context.addCookies([{ name: 'altshelf-store', value: 'sidestore', url: baseURL! }])
    await page.goto('/apps/com.rileytestut.Clip')
    const hero = page.locator('[data-slot="hero"]')
    await expect(hero.getByText('Not available on SideStore')).toBeVisible()
    await expect(hero.getByRole('button', { name: /^Get/ })).toHaveCount(0)

    await hero.getByRole('button', { name: 'Switch to AltStore PAL' }).tap()
    await expect(hero.getByRole('button', { name: 'Get Clip' })).toBeVisible()
    // Safari gives no focus to a button that is pressed, so there is none to give back.
    if (browserName === 'chromium') {
      await expect(hero.getByRole('button', { name: 'Get Clip' })).toBeFocused()
    }
  })
})

/** The page a switch brings is made anew. What it has to say is said by a region that was there before it. */
test('a store that cannot install the app is read out after the switch to it', async ({ page }) => {
  await page.goto('/apps/com.rileytestut.Clip')
  const news = page.locator('[data-slot="store-news"]')
  await expect(news).toBeEmpty()

  await chooseStore(page, 'SideStore')
  await expect(page.locator('[data-slot="hero"]').getByText('Not available on SideStore')).toBeVisible()
  await expect(news).toHaveText('Not available on SideStore')

  await chooseStore(page, 'PAL')
  await expect(page.locator('[data-slot="hero"]').getByRole('button', { name: 'Get Clip' })).toBeVisible()
  await expect(news).toBeEmpty()
})

test('a store chosen in one tab is the other tab’s as well', async ({ page, context }) => {
  await page.goto('/apps/com.rileytestut.Clip')
  await expect(page.locator('[data-slot="hero"]').getByRole('button', { name: 'Get Clip' })).toBeVisible()
  const other = await context.newPage()
  await other.setViewportSize({ width: 1280, height: 900 })
  await other.goto('/')
  await chooseStore(other, 'SideStore')

  await expect(page.locator('[data-slot="hero"]').getByText('Not available on SideStore')).toBeVisible()
  await expect(page.locator('[data-slot="store-menu-trigger"]')).toContainText('SideStore')
})

test('a store chosen in another tab leaves a form as it was filled in', async ({ page, context }) => {
  await page.goto('/submit')
  await page.locator('form[data-slot="submit-form"][data-hydrated]').waitFor()
  const address = page.getByLabel('Source URL')
  await address.fill('https://apps.example/half-writ')
  const other = await context.newPage()
  await other.setViewportSize({ width: 1280, height: 900 })
  await other.goto('/')
  await chooseStore(other, 'SideStore')

  // It says the store at once, and has asked for nothing.
  await expect(page.locator('[data-slot="store-menu-trigger"]')).toContainText('SideStore')
  await page.waitForTimeout(1000)
  await expect(address).toHaveValue('https://apps.example/half-writ')

  // The page behind it is the new store's once the form has gone.
  const brought = page.waitForResponse((response) => response.request().headers()['rsc'] === '1')
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await brought
})

/** The switch brings the page again with every control made anew, and a reader at a keyboard stays where they were. */
test.describe('the focus after a store switch', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'Safari leaves buttons out of the Tab order')

  const chooseByKeyboard = async (page: Page): Promise<void> => {
    const picker = page.getByRole('dialog', { name: 'Get opens' })
    await expect(picker).toBeVisible()
    await picker.getByRole('radio', { name: 'Every store' }).focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(picker.getByRole('radio', { name: 'AltStore Classic' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }

  test('returns to the pill, from its picker and from the settings behind it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/sources/stix/apps')
    await page.getByRole('main').getByRole('button', { name: 'Store: Every store' }).focus()
    await page.keyboard.press('Enter')
    await chooseByKeyboard(page)

    // Clip is a PAL app: its going says that this is the new page.
    await expect(page.locator('a[href$="/apps/com.rileytestut.Clip"]')).toHaveCount(0)
    const pill = page.getByRole('main').getByRole('button', { name: 'Store: Classic' })
    await expect(pill).toBeFocused()

    await page.keyboard.press('Enter')
    await page.getByRole('dialog', { name: 'Get opens' }).getByRole('button', { name: 'Settings' }).press('Enter')
    await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Store: Classic' }).press('Enter')
    // The last of two: the picker the settings came from is still there, inert, under them.
    await page.getByRole('radio', { name: 'AltStore Classic' }).last().press('ArrowUp')
    await page.keyboard.press('Enter')
    await expect(page.locator('a[href$="/apps/com.rileytestut.Clip"]').first()).toBeVisible()
    await expect(page.getByRole('main').getByRole('button', { name: 'Store: PAL' })).toBeFocused()
  })

  test('returns on a desktop to the switcher, and to Settings where it was chosen there', async ({ page }) => {
    await page.goto('/sources/stix/apps')
    const clip = page.locator('a[href$="/apps/com.rileytestut.Clip"]')
    await page.getByRole('button', { name: 'Settings', exact: true }).focus()
    await page.keyboard.press('Enter')
    await page
      .getByRole('dialog', { name: 'Settings' })
      .getByRole('button', { name: 'Store: Every store' })
      .press('Enter')
    await chooseByKeyboard(page)
    await expect(clip).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Settings', exact: true })).toBeFocused()

    const switcher = page.locator('[data-slot="store-menu-trigger"]')
    await switcher.focus()
    await page.keyboard.press('Enter')
    await page.getByRole('menuitemradio', { name: 'PAL' }).press('Enter')
    await expect(clip.first()).toBeVisible()
    await expect(switcher).toBeFocused()
  })

  test('returns on an iPad to the button of the panel the switcher is in', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 })
    await page.goto('/sources/stix/apps')
    const toggle = page.getByRole('button', { name: 'Show sidebar' })
    await toggle.press('Enter')
    await page.getByRole('dialog', { name: 'Sidebar' }).locator('[data-slot="store-menu-trigger"]').press('Enter')
    await page.getByRole('menuitemradio', { name: 'Classic' }).press('Enter')
    await expect(page.locator('a[href$="/apps/com.rileytestut.Clip"]')).toHaveCount(0)
    await expect(toggle).toBeFocused()
  })
})

for (const way of ['mouse', 'finger'] as const) {
  test.describe(`a store chosen with a ${way}`, () => {
    test.use(way === 'finger' ? { hasTouch: true, viewport: { width: 390, height: 844 } } : {})

    test('leaves no focus ring behind on the next page', async ({ page }) => {
      if (way === 'finger') {
        await page.setViewportSize({ width: 390, height: 844 })
      }
      await page.goto('/sources/stix/apps')
      if (way === 'mouse') {
        await chooseStore(page, 'Classic')
      } else {
        await page.getByRole('main').getByRole('button', { name: 'Store: Every store' }).tap()
        await page.getByRole('dialog', { name: 'Get opens' }).getByText('AltStore Classic', { exact: true }).tap()
      }
      await expect(page.locator('a[href$="/apps/com.rileytestut.Clip"]')).toHaveCount(0)
      await expect(page.getByRole('dialog')).toHaveCount(0)
      // The focus is given back in the new page's first frame.
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))

      await expect(page.locator(':focus-visible')).toHaveCount(0)
    })
  })
}

test('the store choice survives a reload, because it is a cookie', async ({ page }) => {
  await page.goto('/sources/stix/apps')
  await chooseStore(page, 'Classic')
  await expect(page.locator('a[href$="/apps/com.rileytestut.Clip"]')).toHaveCount(0)

  await page.reload()

  // The cookie chose the page, so the first paint is already the store's: the row is never briefly there.
  await expect(page.locator('a[href$="/apps/com.rileytestut.Delta"]')).toBeVisible()
  await expect(page.locator('a[href$="/apps/com.rileytestut.Clip"]')).toHaveCount(0)
  await expect(page.locator('[data-slot="store-menu-trigger"]')).toContainText('Classic')
})

test('a store switch reaches the next page', async ({ page }) => {
  // The page is in the router's cache for every store before the switch, so a stale one would be shown after it.
  const prefetched = page.waitForResponse((response) => new URL(response.url()).pathname === '/games')
  await page.goto('/')
  // The sidebar's own Games: a link that is there for every store. Today's tiles are not, because Today lists only the
  // categories in which the reader's store has something (ADR 0043).
  const games = page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Games', exact: true })
  await games.hover()
  await prefetched

  await chooseStore(page, 'PAL')
  await expect(page.locator('[data-slot="store-menu-trigger"]')).toContainText('PAL')
  await games.click()

  // Delta is a game for every store but PAL.
  await expect(page).toHaveURL(/\/games$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Games' })).toBeVisible()
  await expect(page.locator('a[href$="/apps/com.rileytestut.Delta"]')).toHaveCount(0)

  // And the page does show it to a reader of another, or its absence above would prove nothing.
  await chooseStore(page, 'Classic')
  await expect(page.locator('a[href$="/apps/com.rileytestut.Delta"]').first()).toBeVisible()
})

// One page kept after its first render and one kept by its header: the two ways ADR 0048 has.
for (const path of ['/sources/stix', '/sources/stix/apps']) {
  test(`${path} is each reader's own store at one address, and says so nowhere`, async ({ request, baseURL }) => {
    const read = async (store?: string) => {
      const response = await request.get(
        path,
        store === undefined ? {} : { headers: { cookie: `altshelf-store=${store}` } }
      )
      expect(response.url()).toBe(`${baseURL}${path}`)
      return (await response.text()).replaceAll(/<script[\s\S]*?<\/script>/gu, '')
    }
    const clip = '/apps/com.rileytestut.Clip"'
    const delta = '/apps/com.rileytestut.Delta"'

    // Twice each and alternately, so a copy kept for one store would be handed to the next.
    for (const round of ['first', 'second']) {
      const every = await read()
      expect(every, `every store, ${round}`).toContain(clip)
      expect(every, `every store, ${round}`).toContain(delta)

      const pal = await read('pal')
      expect(pal, `PAL, ${round}`).toContain(clip)
      expect(pal, `PAL, ${round}`).not.toContain(delta)

      const classic = await read('classic')
      expect(classic, `Classic, ${round}`).not.toContain(clip)
      expect(classic, `Classic, ${round}`).toContain(delta)

      // The store is a segment only the server sees: no link and no canonical carries it.
      expect(pal).not.toMatch(/(?:href|action)="[^"]*\/pal(?:\/|")/)
      expect(pal).toContain(`rel="canonical" href="https://altshelf.app${path}"`)
    }
  })
}

test('the appearance choice writes the class the tokens key off', async ({ page }) => {
  await page.goto('/sources/stix')

  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Dark', exact: true }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)

  await page.reload()
  await expect(page.locator('html')).toHaveClass(/dark/)
})

test('the document boots with sensitive artwork blurred, with or without the script', async ({ page }) => {
  await page.goto('/sources/stix')

  // Served as an attribute rather than added by the script, so a reader with JavaScript off still gets the blur.
  await expect(page.locator('html')).toHaveAttribute('data-nsfw', 'blur')
})

/**
 * The primitives are actually styled.
 *
 * This exists because they were not, and nothing noticed. Tailwind detects content by walking up from the
 * stylesheet and skips `node_modules`, which is how the application reaches `@altshelf/ui`, so every class that
 * appeared only in a primitive was absent from the build. jsdom applies no CSS, the structural assertions passed
 * either way, and Storybook's build is rooted inside the package — so the one place it was visible was the site.
 *
 * Asserting computed style rather than class names is the point: a class that is on the element but generates no
 * rule is exactly the failure being guarded against.
 */
test('a button carries the styles the preset gives it', async ({ page }) => {
  await page.goto('/sources/stix')

  const button = page.getByRole('button', { name: 'Add STiX Apps' })
  const style = await button.evaluate((node) => {
    const computed = getComputedStyle(node)
    // Read both spellings: WebKit still reports these only under its own prefix, and the unprefixed lookup comes
    // back undefined there rather than failing — which reads as "the style is missing" when it is present.
    const property = (name: string) => computed.getPropertyValue(name) || computed.getPropertyValue(`-webkit-${name}`)
    return {
      radius: computed.borderRadius,
      select: property('user-select'),
      colour: computed.color,
      ground: computed.backgroundImage,
      frost: property('backdrop-filter')
    }
  })

  // Luma's base: a 26px round on a control 36px tall, which is why the registry's own button is the Get pill.
  expect(Number.parseFloat(style.radius)).toBeGreaterThan(20)
  expect(style.select).toBe('none')
  // A header's Get is clear glass, and its ground is the material's: a fill in a gradient, and white words. It blurs
  // nothing, because the art behind it is a blur already and never moves under it. The material paints to its own edge, so the preset's `background-clip` says nothing about it.
  expect(style.ground).toContain('gradient')
  expect(style.frost).toBe('none')
  expect(style.colour).toMatch(/^(rgb\(255, 255, 255\)|oklch\(1 0 0\))$/)
})

test('nothing moves under a press: the App Store darkens the ground and translates nothing', async ({ page }) => {
  await page.goto('/sources/stix')

  // §20.7 removed Luma's `active:translate-y-px` from the button base: a press changes a pill's ground and nothing
  // else, which is what apps.apple.com does.
  const button = page.getByRole('button', { name: 'Copy the feed address' })
  await button.scrollIntoViewIfNeeded()
  const box = await button.boundingBox()
  expect(box).not.toBeNull()

  await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + (box?.height ?? 0) / 2)
  await page.mouse.down()

  await expect.poll(() => button.evaluate((node) => getComputedStyle(node).translate)).toBe('none')
  await page.mouse.up()
})
