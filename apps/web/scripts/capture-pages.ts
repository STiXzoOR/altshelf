/**
 * Captures every page §19.7 names on each class of device in both schemes, for the review that closes a milestone.
 *
 * Run against a local build over the end-to-end database, the way `pnpm e2e` does:
 *
 *   node --experimental-strip-types scripts/capture-pages.ts <out-dir> [base-url]
 *
 * The output is never committed. The screens are the review's, and the layout spec's: a phone, a phone on its side and a
 * tablet with touch, and a desktop with a mouse, because the pointer is part of what chooses the chrome.
 */
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { DEVICE_CLASSES } from '../__e2e-tests__/support/device-classes.ts'

const SCHEMES = ['light', 'dark'] as const

/** Every page in §19.7, named for the file it becomes. */
const PAGES = [
  { slug: 'home', path: '/' },
  { slug: 'browse', path: '/apps' },
  { slug: 'browse-query', path: '/apps?q=delta' },
  { slug: 'catalogue', path: '/catalogue' },
  { slug: 'games', path: '/games' },
  { slug: 'emulators', path: '/games/emulators' },
  { slug: 'games-list', path: '/games/recent' },
  { slug: 'category', path: '/categories/utilities' },
  { slug: 'app', path: '/apps/com.rileytestut.Delta' },
  { slug: 'app-versions', path: '/apps/com.rileytestut.Delta/versions' },
  { slug: 'directory', path: '/sources' },
  { slug: 'news', path: '/news' },
  { slug: 'story', path: '/news/stix/delta-1-7' },
  { slug: 'not-found', path: '/nowhere/delta' },
  { slug: 'about', path: '/about' },
  { slug: 'guide', path: '/guide' },
  { slug: 'status', path: '/status' },
  { slug: 'submit', path: '/submit' },
  { slug: 'source', path: '/sources/stix' },
  { slug: 'source-apps', path: '/sources/stix/apps' },
  { slug: 'source-app', path: '/sources/stix/apps/com.rileytestut.Delta' },
  { slug: 'source-app-versions', path: '/sources/stix/apps/com.rileytestut.Delta/versions' },
  { slug: 'source-news', path: '/sources/stix/news' }
] as const

const outDir = process.argv[2]
if (outDir === undefined) {
  throw new Error('usage: capture-pages.ts <out-dir> [base-url]')
}
const baseUrl = process.argv[3] ?? 'http://localhost:3100'

await mkdir(outDir, { recursive: true })
const browser = await chromium.launch()

for (const scheme of SCHEMES) {
  for (const device of DEVICE_CLASSES) {
    const context = await browser.newContext({
      viewport: device.viewport,
      hasTouch: device.hasTouch,
      isMobile: device.isMobile,
      colorScheme: scheme,
      deviceScaleFactor: 2
    })
    const page = await context.newPage()
    for (const target of PAGES) {
      await page.goto(`${baseUrl}${target.path}`, { waitUntil: 'networkidle' })
      const file = join(outDir, `${target.slug}-${device.name}-${scheme}.png`)
      await page.screenshot({ path: file, fullPage: true })
      process.stdout.write(`${file}\n`)
    }
    await context.close()
  }
}

await browser.close()
