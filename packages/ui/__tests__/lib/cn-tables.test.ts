import { createCn } from 'cn/config'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import tables from '@altshelf/ui/lib/cn-tables'
import { cn } from '@altshelf/ui/lib/utils'
import CN_CONFIG from '../../scripts/cn-config'
import { compileTables } from '../../scripts/cn-tables'

/**
 * The merge tables are compiled here and not in the reader's browser, where the compiler and Tailwind's whole
 * configuration were the largest thing on every page that none of them needed. Two things can go wrong with a generated
 * file: it is stale, or it does not say what the configuration says.
 */

/** One of each kind of class the interface uses, ours included, every one of which is merged with every other. */
const CLASSES = [
  ...'p-4 px-2 ps-3 -mx-6.25 ms-2 m-0 gap-2 gap-x-6 size-4 w-full h-8 min-w-0 max-w-5xl'.split(' '),
  ...'text-sm text-title-3 text-body text-primary text-center text-[13px] leading-5 font-medium'.split(' '),
  ...'rounded-full rounded-t-3xl border border-2 border-border ring-2 ring-foreground/5 shadow-lg'.split(' '),
  ...'material-glass material-thumb bleed flood scroll-px-4 scroll-ps-2 bg-muted bg-clip-text bg-linear-to-t'.split(
    ' '
  ),
  ...'flex grid hidden absolute relative inset-0 start-1/2 top-1/2 z-50 overflow-hidden opacity-50'.split(' '),
  ...'hover:bg-muted sm:p-4 sm:px-2 phone:hidden data-open:flex *:[a]:underline [mask-type:alpha] px-2!'.split(' '),
  ...'translate-x-1/2 -translate-x-1/2 animate-in fade-in-0 duration-100 transition-colors line-clamp-2 unknown'.split(
    ' '
  )
]

describe('the merge tables', () => {
  it('are what the configuration compiles to; run pnpm --filter @altshelf/ui cn:build', async () => {
    const folder = mkdtempSync(join(tmpdir(), 'cn-tables-'))
    try {
      const out = join(folder, 'cn-tables.mjs')
      await compileTables(out)
      // Node's own loader: Vite's serves nothing from outside the workspace.
      const fresh: unknown = createRequire(import.meta.url)(out)

      expect(fresh).toEqual(expect.objectContaining({ default: tables }))
    } finally {
      rmSync(folder, { recursive: true })
    }
  })

  it('merge every pair of classes as the configuration read at run time does', () => {
    const compiled = createCn<'material' | 'bleed' | 'flood'>(CN_CONFIG)
    const pairs = CLASSES.flatMap((first) => CLASSES.map((second) => [first, second] as const))

    expect(pairs.map(([first, second]) => cn(first, second))).toEqual(
      pairs.map(([first, second]) => compiled(first, second))
    )
  })

  it('come without the compiler, which no page has a use for', () => {
    expect(readFileSync(join(import.meta.dirname, '../../src/lib/utils.ts'), 'utf8')).not.toMatch(
      /from 'cn\/(config|compiler|build)'/
    )
  })
})
