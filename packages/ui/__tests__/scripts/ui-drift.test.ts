import { describe, expect, it } from 'vitest'
import { missingLedgerEntries, parseView, resolveAliases } from '../../scripts/ui-drift'

/**
 * The registry version of a component arrives inside the CLI's box drawing, so the parser is where this script is
 * most likely to be wrong. It is separated from the process call for exactly that reason.
 */

const VIEW = `- Resolving items.
┌ shadcn add spinner (dry run)
│
├ src/components/spinner.tsx (overwrite) 12 lines
│ ┌──────────────────────────────────────────────
│ │ import { cn } from "@altshelf/ui/lib/utils"
│ │
│ │ export { Spinner }
│ └──────────────────────────────────────────────
│
└ Run without --dry-run to apply.
`

describe('parseView', () => {
  it('recovers the file and its content', () => {
    expect(parseView(VIEW)).toEqual(
      new Map([['src/components/spinner.tsx', 'import { cn } from "@altshelf/ui/lib/utils"\n\nexport { Spinner }']])
    )
  })

  it('survives the colour codes the CLI emits on a terminal', () => {
    const esc = String.fromCharCode(27)
    const coloured = VIEW.replace('spinner.tsx (overwrite)', `${esc}[36mspinner.tsx${esc}[39m (overwrite)`)

    expect([...parseView(coloured).keys()]).toEqual(['src/components/spinner.tsx'])
  })

  it('reads more than one file from one run', () => {
    const two = `${VIEW}├ src/components/item.tsx (overwrite) 2 lines
│ ┌──────────────────────────────────────────────
│ │ export { Item }
│ └──────────────────────────────────────────────
`

    expect([...parseView(two).keys()]).toEqual(['src/components/spinner.tsx', 'src/components/item.tsx'])
  })

  it('returns nothing when no component was viewed', () => {
    expect(parseView('- Resolving items.\n')).toEqual(new Map())
  })
})

describe('missingLedgerEntries', () => {
  it('names a drifted component with no ledger file', () => {
    expect(missingLedgerEntries(['spinner', 'item'], new Set(['item']))).toEqual(['spinner'])
  })

  it('is quiet when every drifted component is recorded', () => {
    expect(missingLedgerEntries(['item'], new Set(['item', 'sidebar']))).toEqual([])
  })
})

describe('resolveAliases', () => {
  it('maps the registry’s bare utils alias onto the package’s own path, so the comparison is code against code', () => {
    // The CLI’s `--view` leaves `cn` unresolved while it resolves the component aliases; compared as written, every
    // vendored file drifted on the first pull request that touched one (2026-09-04).
    expect(resolveAliases('import { cn } from "cn"\nimport { Button } from "@altshelf/ui/components/button"')).toBe(
      'import { cn } from "@altshelf/ui/lib/utils"\nimport { Button } from "@altshelf/ui/components/button"'
    )
  })

  it('leaves a source with nothing to resolve alone', () => {
    expect(resolveAliases('const cn = 1')).toBe('const cn = 1')
  })
})
