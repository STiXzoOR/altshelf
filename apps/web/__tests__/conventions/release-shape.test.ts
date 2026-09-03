import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

interface WorkflowStep {
  uses?: string
  run?: string
  with?: Record<string, unknown>
}

const root = join(import.meta.dirname, '../../../..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')

describe('release shape', () => {
  it('does not ignore the two published packages, so a changeset-less change to them is rejected', () => {
    const config = JSON.parse(read('.changeset/config.json'))
    expect(config.ignore).toEqual([])
  })

  it('opens a version pull request but publishes nothing until core and cli have a build', () => {
    const release = parse(read('.github/workflows/release.yml'))
    const step = release.jobs.changesets.steps.find((candidate: WorkflowStep) =>
      candidate.uses?.startsWith('changesets/action')
    )
    expect(step.with.version).toBe('pnpm changeset version')
    expect(step.with).not.toHaveProperty('publish')
  })

  it('pins the Lighthouse CLI in one place only', () => {
    const workspace = parse(read('pnpm-workspace.yaml'))
    const lighthouse = parse(read('.github/workflows/lighthouse.yml'))
    const run = lighthouse.jobs.lhci.steps.at(-1).run as string
    expect(workspace.catalog['@lhci/cli']).toBeTypeOf('string')
    expect(run).not.toMatch(/@lhci\/cli@\d/)
  })

  // A version-pinned cooldown exception is temporary by definition. The comment beside it says when the package
  // matures; once that instant passes the entry is dead weight and this fails, so nobody has to remember.
  it('carries no dependency cooldown exception past the date it says it expires', () => {
    const lines = read('pnpm-workspace.yaml')
      .split('\n')
      .filter((line) => /^\s+- \S*@\d+\.\d+\.\d+'?\s*#/.test(line))
    const expired = lines.filter((line) => {
      const stated = line.match(/remove after (\S+)$/)?.[1]
      return stated === undefined || new Date(stated).getTime() < Date.now()
    })
    expect(expired, 'remove these and re-run pnpm install').toEqual([])
  })

  // @google/design.md is deliberately not here: knip fails a declared dependency with no consumer, and its
  // consumer (DESIGN.md and the design:lint script) is Task B6's deliverable. B6 declares it.
  it('declares every catalog binary the workflows and hooks invoke today', () => {
    const manifest = JSON.parse(read('package.json'))
    const declared = { ...manifest.dependencies, ...manifest.devDependencies }
    expect(declared['@lhci/cli'], '@lhci/cli').toBe('catalog:')
    expect(manifest.scripts.lighthouse, 'a script so knip sees the binary').toContain('lhci')
    const web = JSON.parse(read('apps/web/package.json'))
    expect(web.devDependencies.yaml).toBe('catalog:')
  })
})
