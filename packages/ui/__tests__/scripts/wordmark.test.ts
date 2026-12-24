// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { WORDMARK } from '@altshelf/ui/brand/wordmark-path'
import { buildWordmark } from '../../scripts/wordmark'

const committed = join(import.meta.dirname, '../../src/brand/wordmark-path.ts')

it('is what the script draws from the vendored font', () => {
  expect(readFileSync(committed, 'utf8')).toBe(buildWordmark())
})

it('stands upright on its baseline, the letters above it and nothing below but the roundings', () => {
  // SVG counts down the page and a font counts up, so a flipped word would still pass every other test.
  const [, top = 0, , height = 0] = WORDMARK.viewBox.split(' ').map(Number)

  expect(top).toBeLessThan(-70)
  expect(top + height).toBeGreaterThan(0)
  expect(top + height).toBeLessThan(3)
})
