import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

/**
 * ADR 0049: every unstyled primitive comes from UI SDK. The components move one task at a time, and this list is
 * the ones that have not; it only ever gets shorter, and it goes when the last of them does.
 */

const components = join(import.meta.dirname, '../../../../packages/ui/src/components')

const STILL_TO_MOVE = [
  'alert-dialog.tsx',
  'badge.tsx',
  'button-group.tsx',
  'button.tsx',
  'dialog.tsx',
  'drawer.tsx',
  'dropdown-menu.tsx',
  'input.tsx',
  'item.tsx',
  'popover.tsx',
  'radio-group.tsx',
  'separator.tsx',
  'sheet.tsx',
  'sidebar.tsx',
  'switch.tsx',
  'tabs.tsx',
  'toggle-group.tsx',
  'toggle.tsx',
  'tooltip.tsx'
]

it('no component imports @base-ui/react', () => {
  const importers = readdirSync(components).filter((name) =>
    readFileSync(join(components, name), 'utf8').includes("from '@base-ui/react")
  )

  expect(importers.toSorted()).toEqual(STILL_TO_MOVE)
})
