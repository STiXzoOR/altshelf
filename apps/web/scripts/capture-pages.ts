/**
 * Captures every page §19.7 names on each class of device in both schemes, for the review that closes a milestone.
 *
 * Run against a local build over the end-to-end database, the way `pnpm e2e` does:
 *
 *   node --experimental-strip-types scripts/capture-pages.ts <out-dir> [base-url]
 *
 * The output is never committed, except the README's pictures, which `--readme [base-url]` takes into `docs/readme/`. Take
 * those from the finished site with the real catalogue behind it, and look at each: the artwork is third parties'. The screens are the review's, and the layout spec's: a phone, a phone on its side and a
 * tablet with touch, and a desktop with a mouse, because the pointer is part of what chooses the chrome.
 */
import { type Browser, chromium, type Page } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { DEVICE_CLASSES, type DeviceScreen } from '../__e2e-tests__/support/device-classes.ts'
import { captureRequestFrom } from './capture-request.ts'
import { brokenPictures, README_FILES, readPage, SCHEMES, stillLoading, weigh } from './readme-pictures.ts'

const README_FOLDER = join(import.meta.dirname, '../../../docs/readme')
const SCALE = 2
/** Of the README's pictures, in CSS pixels, on every device. */
const CORNER = 20
/** How long a page may take to have everything on screen. */
const PATIENCE = 30_000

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

const screenOf = (device: DeviceScreen) => ({
  viewport: device.viewport,
  hasTouch: device.hasTouch,
  isMobile: device.isMobile,
  deviceScaleFactor: SCALE
})

async function captureReview(browser: Browser, baseUrl: string, outDir: string): Promise<void> {
  await mkdir(outDir, { recursive: true })
  for (const scheme of SCHEMES) {
    for (const device of DEVICE_CLASSES) {
      const context = await browser.newContext({ ...screenOf(device), colorScheme: scheme })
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
}

/** Waits until everything on screen is there, and throws when it never is or when an image on it is broken. */
async function settle(page: Page, name: string): Promise<void> {
  const deadline = Date.now() + PATIENCE
  let facts = await page.evaluate(readPage)
  while (stillLoading(facts).length > 0) {
    if (Date.now() > deadline) {
      throw new Error(`${name} still loads: ${stillLoading(facts).join(', ')}`)
    }
    await page.waitForTimeout(250)
    facts = await page.evaluate(readPage)
  }
  const broken = brokenPictures(facts)
  if (broken.length > 0) {
    throw new Error(`${name} has a broken picture: ${broken.join(', ')}`)
  }
}

/** Rounded by the picture itself, because GitHub takes a README's styles away. */
function rounded(png: Buffer, device: DeviceScreen): Promise<Buffer> {
  const width = device.viewport.width * SCALE
  const height = device.viewport.height * SCALE
  const mask = `<svg width="${width}" height="${height}"><rect width="100%" height="100%" rx="${CORNER * SCALE}"/></svg>`

  return sharp(png)
    .composite([{ input: Buffer.from(mask), blend: 'dest-in' }])
    .webp({ quality: 80, effort: 6 })
    .toBuffer()
}

/** Writes nothing until all of them are taken and weighed, so a run that failed leaves the old ones whole. */
async function captureReadme(browser: Browser, baseUrl: string): Promise<void> {
  const taken: { name: string; bytes: number; picture: Buffer }[] = []
  for (const file of README_FILES) {
    const device = DEVICE_CLASSES.find((each) => each.name === file.device)
    if (device === undefined) {
      throw new Error(`There is no screen called ${file.device}`)
    }
    const context = await browser.newContext({
      ...screenOf(device),
      colorScheme: file.scheme,
      locale: 'en-GB',
      reducedMotion: 'reduce',
      serviceWorkers: 'block'
    })
    const page = await context.newPage()
    const answer = await page.goto(`${baseUrl}${file.path}`, { waitUntil: 'networkidle' })
    if (answer?.status() !== 200) {
      throw new Error(`${file.path} answered ${answer?.status() ?? 'nothing'}`)
    }
    await page.evaluate(() => document.fonts.ready.then(() => true))
    await settle(page, file.name)
    const picture = await rounded(await page.screenshot(), device)
    taken.push({ name: file.name, bytes: picture.byteLength, picture })
    process.stdout.write(`${file.name}  ${picture.byteLength}\n`)
    await context.close()
  }
  const total = weigh(taken)

  await mkdir(README_FOLDER, { recursive: true })
  for (const file of taken) {
    await writeFile(join(README_FOLDER, file.name), file.picture)
  }
  process.stdout.write(`${taken.length} pictures, ${total} bytes together\n`)
}

const request = captureRequestFrom(process.argv.slice(2))
const browser = await chromium.launch()
try {
  await (request.kind === 'readme'
    ? captureReadme(browser, request.baseUrl)
    : captureReview(browser, request.baseUrl, request.outDir))
} finally {
  await browser.close()
}
