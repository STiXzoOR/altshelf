import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { stripLocalPaths } from '../../scripts/shadcn-baseline'

const root = join(import.meta.dirname, '../../../..')
const baseline = () => readFileSync(join(root, 'packages/ui/.shadcn-baseline.json'), 'utf8')

describe('shadcn baseline', () => {
  it('removes resolvedPaths at any depth', () => {
    const info = {
      project: { framework: 'Manual' },
      config: { style: 'base-luma', resolvedPaths: { cwd: '/Users/someone/dev/altshelf' } },
      components: [{ name: 'button', resolvedPaths: { file: '/Users/someone/dev/altshelf/button.tsx' } }]
    }
    expect(JSON.stringify(stripLocalPaths(info))).not.toContain('resolvedPaths')
    expect(JSON.stringify(stripLocalPaths(info))).not.toContain('/Users/someone')
  })

  it('leaves everything else intact', () => {
    const info = { config: { style: 'base-luma', typescript: true, nested: { keep: [1, 2] } } }
    expect(stripLocalPaths(info)).toEqual(info)
  })

  it('does not modify its input', () => {
    const info = { config: { resolvedPaths: { cwd: '/tmp/x' } } }
    stripLocalPaths(info)
    expect(info.config.resolvedPaths).toBeDefined()
  })

  // This repository is destined to be public. A committed absolute path is a leak, not a style problem.
  it('keeps the committed baseline free of local paths', () => {
    const committed = baseline()
    expect(committed).not.toContain('resolvedPaths')
    expect(committed).not.toContain(homedir())
    expect(committed).not.toMatch(/"\/(Users|home)\//)
  })
})
