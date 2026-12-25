import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

/**
 * ADR 0049: every unstyled primitive comes from UI SDK. The house lint rule says so of every file; this says it of
 * the components by name, because `pnpm ui:add` still brings one in on Base UI and it is moved before it is
 * committed.
 */

const components = join(import.meta.dirname, '../../../../packages/ui/src/components')

it('no component imports @base-ui/react', () => {
  const importers = readdirSync(components).filter((name) =>
    readFileSync(join(components, name), 'utf8').includes("from '@base-ui/react")
  )

  expect(importers).toEqual([])
})
