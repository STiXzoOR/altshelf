import { lstatSync, readdirSync, readFileSync, readlinkSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../../../..')
const WORKSPACES = [
  'apps/web',
  'packages/ui',
  'packages/core',
  'packages/cli',
  'packages/db',
  'packages/indexer',
  'packages/registry'
]
const PARTS = ['## Identity', '## Public surface', '## When to use', '## Before building', '## Anti-patterns']

const rootAgents = () => readFileSync(join(root, 'AGENTS.md'), 'utf8')

describe('AGENTS.md', () => {
  it('exists in every workspace in the five-part shape', () => {
    for (const workspace of WORKSPACES) {
      const body = readFileSync(join(root, workspace, 'AGENTS.md'), 'utf8')
      for (const part of PARTS) {
        expect(body, workspace).toContain(part)
      }
      // Every identity paragraph must say what the package is NOT; the emphasis markers are the house style.
      expect(body, workspace).toMatch(/is (?:\*\*)?not(?:\*\*)?\b/)
    }
  })

  it('symlinks CLAUDE.md to AGENTS.md', () => {
    expect(lstatSync(join(root, 'CLAUDE.md')).isSymbolicLink()).toBe(true)
    expect(readlinkSync(join(root, 'CLAUDE.md'))).toBe('AGENTS.md')
  })

  it('indexes every pattern file from the root, and nothing that does not exist', () => {
    const body = rootAgents()
    const files = readdirSync(join(root, 'docs/patterns')).toSorted()
    for (const file of files) {
      expect(body).toContain(`docs/patterns/${file}`)
    }
    const linked = [...body.matchAll(/docs\/patterns\/([\w-]+\.md)/g)].map((m) => m[1])
    expect([...new Set(linked)].toSorted()).toEqual(files)
  })

  it('routes every workspace and names DESIGN.md and CONTEXT.md as required reading', () => {
    const body = rootAgents()
    for (const workspace of WORKSPACES) {
      expect(body).toContain(workspace)
    }
    expect(body).toContain('DESIGN.md')
    expect(body).toContain('CONTEXT.md')
  })

  it('states the twelve workspace rules as a numbered list', () => {
    const body = rootAgents()
    const section = body.slice(body.indexOf('## Workspace rules'))
    expect([...section.matchAll(/^\d+\. /gm)].length).toBeGreaterThanOrEqual(12)
  })
})
