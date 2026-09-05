import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * A loading placeholder holds the layout the page will paint (§19.9, §20.8), so it draws the App Store's shapes:
 * a card is rounded at 17, a chart card is square and rounded at 24, a lockup is 64px tall. A placeholder at the
 * old corners is a page that changes shape when its data arrives.
 */
const root = join(import.meta.dirname, '../..')
const FILES = [
  'modules/storefront/skeletons.tsx',
  'app/[locale]/(hub)/page.tsx',
  'app/[locale]/(hub)/apps/page.tsx',
  'app/[locale]/(hub)/sources/page.tsx',
  'app/[locale]/(hub)/news/page.tsx'
]

describe('the loading placeholders', () => {
  for (const file of FILES) {
    it(`${file} draws no shape the App Store does not: no 22px or 26px corners, no four-by-five card`, () => {
      const source = readFileSync(join(root, file), 'utf8')
      const skeletons = [...source.matchAll(/<Skeleton[^>]*className='([^']*)'/g)].map((match) => match[1] ?? '')

      expect(skeletons.length).toBeGreaterThan(0)
      for (const classes of skeletons) {
        expect(classes, classes).not.toMatch(/rounded-3xl|aspect-\[4\/5\]|aspect-4\/5|lg:w-64/)
      }
    })
  }

  it('draws the chart card square and rounded at 24, and the lockup at 64px', () => {
    const source = readFileSync(join(root, 'modules/storefront/skeletons.tsx'), 'utf8')

    expect(source).toContain("cell: 'aspect-square w-full rounded-2xl'")
    expect(source).toContain("cell: 'h-16 rounded-xl'")
  })
})
