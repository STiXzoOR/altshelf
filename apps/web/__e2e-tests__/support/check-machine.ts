/**
 * Whether the browser on this machine shows the site as a reader's does, in a second and before a run of minutes: a machine
 * that is set to less transparency has no glass, and a hundred tests then say so one by one.
 *
 *     node __e2e-tests__/support/check-machine.ts chromium
 */
import { chromium, webkit } from '@playwright/test'

const browser = await (process.argv[2] === 'webkit' ? webkit : chromium).launch()
const page = await browser.newPage()
await page.setContent('<!doctype html><html style="scrollbar-gutter: stable"><body style="height: 9999px">')
const found = await page.evaluate(() => ({
  'less transparency': matchMedia('(prefers-reduced-transparency: reduce)').matches,
  'less motion': matchMedia('(prefers-reduced-motion: reduce)').matches,
  'scrollbars that take room': document.documentElement.getBoundingClientRect().width < window.innerWidth
}))
await browser.close()

const wrong = Object.entries(found).flatMap(([name, isSo]) => (isSo ? [name] : []))
if (wrong.length > 0) {
  console.error(`This machine is set to ${wrong.join(' and ')}. The browser tests are for one that is not.`)
  process.exitCode = 1
}
