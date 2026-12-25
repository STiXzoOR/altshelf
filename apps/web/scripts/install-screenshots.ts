/**
 * Takes the pictures of `lib/install-screenshots.ts` from a running build, into `public/install`.
 *
 *   node scripts/install-screenshots.ts [base-url]
 *
 * They are committed, with the list of them, once `pnpm format` has set that list. Take them from the finished site with the real catalogue behind it, and look
 * at each: a source's artwork is a third party's, and a mature one is blurred. The day to start it on is the one that
 * `capture-pages.ts` names for the README.
 */
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { INSTALL_SCREENSHOTS, SCREENS } from '../lib/install-screenshots.ts'
import { settle } from './settle.ts'

const web = join(import.meta.dirname, '..')
const folder = join(web, 'public/install')
const baseUrl = process.argv[2] ?? 'http://localhost:3100'

await mkdir(folder, { recursive: true })
const browser = await chromium.launch()

for (const shot of INSTALL_SCREENSHOTS) {
  const screen = SCREENS[shot.screen]
  const isPhone = shot.screen === 'narrow'
  const context = await browser.newContext({
    viewport: { width: screen.width, height: screen.height },
    deviceScaleFactor: screen.scale,
    hasTouch: isPhone,
    isMobile: isPhone,
    colorScheme: 'light',
    locale: 'en-GB',
    reducedMotion: 'reduce',
    serviceWorkers: 'block'
  })
  const page = await context.newPage()
  const answer = await page.goto(`${baseUrl}${shot.path}`, { waitUntil: 'domcontentloaded' })
  if (answer?.status() !== 200) {
    throw new Error(`${shot.path} answered ${answer?.status() ?? 'nothing'}`)
  }
  await page.evaluate(() => document.fonts.ready.then(() => true))
  await settle(page, shot.name)
  await page.screenshot({ path: join(folder, `${shot.name}.jpg`), type: 'jpeg', quality: 80 })
  await context.close()
  console.log(`took ${shot.name}`)
}

await browser.close()
// Last, so a run that stopped halfway announces nothing new.
const names = INSTALL_SCREENSHOTS.map((shot) => shot.name)
await writeFile(join(web, 'lib/install-screenshots.json'), `${JSON.stringify(names, null, 2)}\n`)
