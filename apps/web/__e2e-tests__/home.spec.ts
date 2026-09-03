import { expect, test } from '@playwright/test'

const widths = [320, 360, 375, 430, 768, 1024, 1280, 1920]
const schemes = ['light', 'dark'] as const

for (const scheme of schemes) {
  for (const width of widths) {
    test(`home renders without horizontal overflow at ${width}px in ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      await expect(page.getByRole('heading', { level: 1, name: 'AltShelf' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Get' })).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow).toBeLessThanOrEqual(0)
    })
  }
}
