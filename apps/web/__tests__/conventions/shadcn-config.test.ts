import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * `components.json` is validated strictly by the shadcn CLI: one key outside its schema and the whole file is
 * rejected, so `pnpm ui:add` and `pnpm ui:diff` fail with nothing more useful than "Invalid configuration found".
 * That is a silent trap, because nothing else in the repository reads the file and `pnpm check` stays green.
 *
 * Spec §8.1 names the preset code; this is why it is not recorded here. `pnpm ui:preset` re-applies it instead,
 * which is reproducible in a way a dead JSON key never was.
 */

const root = join(import.meta.dirname, '../../../..')

/** The shadcn 4.20 schema, from https://ui.shadcn.com/schema.json. */
const ALLOWED = new Set([
  '$schema',
  'style',
  'tailwind',
  'rsc',
  'tsx',
  'iconLibrary',
  'aliases',
  'menuColor',
  'menuAccent',
  'rtl',
  'registries'
])

describe.each(['packages/ui/components.json', 'apps/web/components.json'])('%s', (path) => {
  const config = JSON.parse(readFileSync(join(root, path), 'utf8')) as Record<string, unknown>

  it('carries no key outside the shadcn schema', () => {
    expect(Object.keys(config).filter((key) => !ALLOWED.has(key))).toEqual([])
  })

  it('declares the Luma style the preset produced', () => {
    expect(config.style).toBe('base-luma')
  })
})

it('the preset is re-applied by a script rather than recorded in a config the CLI rejects', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { scripts: Record<string, string> }

  expect(pkg.scripts['ui:preset']).toContain('b1tfN9rG6')
  expect(pkg.scripts['ui:preset']).toContain('--only theme')
})
