import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * `shadcn add` writes the registry's utils alias as the bare `cn` package. The package's own `cn`, in `lib/utils`,
 * is built with `createCn` so that the eleven type roles merge as sizes (ADR 0042); a component on the bare package
 * merges `text-sm` and `text-title-3` as two unrelated classes and the registry's size wins. Every vendored component
 * imports the package's own, and `pnpm ui:drift` resolves the registry's alias to the same path before comparing.
 */
const components = join(import.meta.dirname, '../../src/components')

describe('the class merger', () => {
  it('is the package’s own in every component, never the registry’s bare alias', () => {
    const offenders = readdirSync(components)
      .filter((file) => file.endsWith('.tsx'))
      .filter((file) => /from ['"]cn['"]/.test(readFileSync(join(components, file), 'utf8')))

    expect(offenders).toEqual([])
  })
})
