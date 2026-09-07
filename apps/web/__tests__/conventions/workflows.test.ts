import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

/**
 * The workflow table in spec §3.6 is what `.github/workflows` holds.
 *
 * The repository already tests its own shape in this folder; workflows are part of that shape, and a broken cron
 * expression or a workflow with `write-all` is invisible until the day it runs. The four STiX and mirror workflows
 * belong to milestone 7 and are listed as pending so that this test fails the day they land without the list
 * shrinking — ADR 0025, nothing is deferred silently.
 */
const root = join(import.meta.dirname, '../../../..')
const workflowsDir = join(root, '.github/workflows')

/** Named in §3.6, owed by a milestone that has not written it yet. Remove each one the day its file lands. */
const PENDING = [
  'stix-sync.yml',
  'stix-links.yml',
  'stix-release.yml',
  'mirror-feeds.yml',
  // Milestone 4d, Task 12: the indexer moves off the Vercel cron onto a schedule here (ADR 0044).
  'index.yml'
]

interface Workflow {
  name: string
  on: Record<string, unknown> | string
  permissions?: unknown
}

function specWorkflowNames(): string[] {
  const spec = readFileSync(join(root, 'docs/specs/2026-09-02-altshelf-design.md'), 'utf8')
  const section = spec.slice(spec.indexOf('### 3.6 CI workflows'), spec.indexOf('## 4. Feed format package'))
  return [...section.matchAll(/^\| `([a-z0-9-]+\.yml)`/gm)].map((match) => match[1] ?? '')
}

const workflowFiles = (): string[] => readdirSync(workflowsDir).filter((file) => file.endsWith('.yml'))

const workflow = (file: string): Workflow => parse(readFileSync(join(workflowsDir, file), 'utf8')) as Workflow

const isScheduled = (entry: Workflow): boolean => typeof entry.on === 'object' && 'schedule' in entry.on

describe('the workflow table in §3.6 is what .github/workflows holds', () => {
  it('reads the table it checks against', () => {
    expect(specWorkflowNames().length).toBeGreaterThan(5)
  })

  it('has a file for every workflow the spec names, less the ones a milestone still owes', () => {
    const present = workflowFiles()
    const missing = specWorkflowNames().filter((name) => !present.includes(name))
    expect(missing.toSorted()).toEqual(PENDING.toSorted())
  })

  it('has no workflow the spec does not name', () => {
    const named = specWorkflowNames()
    expect(workflowFiles().filter((file) => !named.includes(file))).toEqual([])
  })

  it('gives every scheduled workflow a valid cron and a manual trigger', () => {
    const scheduled = workflowFiles().map(workflow).filter(isScheduled)
    expect(scheduled.map((entry) => entry.name).toSorted()).toEqual(['Discover', 'Health'])
    for (const entry of scheduled) {
      const on = entry.on as { schedule: { cron: string }[]; workflow_dispatch?: unknown }
      expect(on.schedule[0]?.cron, entry.name).toMatch(/^(\S+\s+){4}\S+$/)
      expect(on, entry.name).toHaveProperty('workflow_dispatch')
    }
  })

  it('grants no workflow more permission than it uses', () => {
    // The App has contents:write and pull_requests:write on one repository and nothing else (§12). A workflow
    // with a broader default token is the same exposure by another route.
    for (const file of workflowFiles()) {
      const entry = workflow(file)
      expect(entry.permissions, file).toBeDefined()
      expect(entry.permissions, file).not.toBe('write-all')
    }
  })

  it('never hands a scheduled workflow the repository token as its identity', () => {
    // Both authenticate as the App from secrets, so what they open triggers the checks a bot token would not.
    for (const file of ['discover.yml', 'health.yml']) {
      const text = readFileSync(join(workflowsDir, file), 'utf8')
      expect(text, file).toContain('GITHUB_APP_PRIVATE_KEY')
      expect(text, file).not.toContain('GITHUB_TOKEN')
    }
  })
})

describe('the deployment', () => {
  const vercel = JSON.parse(readFileSync(join(root, 'apps/web/vercel.json'), 'utf8')) as { buildCommand: string }

  it('migrates on a production deployment alone, never from a preview (2026-09-07)', () => {
    // Every deployment shares one database, so a preview's build was migrating production — a branch carrying a
    // destructive migration would have applied it before anyone reviewed the pull request, and every preview spent
    // a connection on a database it does not own. The build itself needs no database: it reads none until a
    // request arrives.
    expect(vercel.buildCommand).toMatch(/VERCEL_ENV/)
    expect(vercel.buildCommand).toMatch(/db:migrate/)
    expect(vercel.buildCommand).toMatch(/&& pnpm turbo run build/)
  })
})
