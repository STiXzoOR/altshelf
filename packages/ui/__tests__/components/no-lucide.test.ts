import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The `base-luma` style declares `lucide-react` as its own dependency, so every component that arrives from the
 * registry brings lucide imports with it. Constraint 2 says icons are Hugeicons through `Icon`. This is the guard
 * that a stripped import never comes back on the next `pnpm ui:add`.
 */

const components = join(import.meta.dirname, '../../src/components')

describe('no lucide in installed components', () => {
  for (const file of readdirSync(components).filter((f) => f.endsWith('.tsx'))) {
    it(`${file} imports no lucide icon`, () => {
      expect(readFileSync(join(components, file), 'utf8')).not.toMatch(/from ['"]lucide-react['"]/)
    })
  }

  it('lucide-react is in no manifest', () => {
    expect(readFileSync(join(import.meta.dirname, '../../package.json'), 'utf8')).not.toContain('lucide-react')
  })
})
