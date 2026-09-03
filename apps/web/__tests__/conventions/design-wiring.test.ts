import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

const root = join(import.meta.dirname, '../../../..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')
/** turbo.json is JSONC — strip the line comments before parsing. */
const readJsonc = (p: string) => JSON.parse(read(p).replaceAll(/^\s*\/\/.*$/gm, ''))

/** A lefthook job: a name, the files it matches, and the command it runs. */
interface HookJob {
  name: string
  glob?: string
  run?: string
}

interface Job {
  permissions?: Record<string, string>
  steps?: { name?: string; run?: string; uses?: string }[]
}

describe('design.md wiring', () => {
  it('lints DESIGN.md in the pre-commit hook when it is staged', () => {
    const hooks = parse(read('lefthook.yml'))
    const job = hooks['pre-commit'].jobs.find((candidate: HookJob) => candidate.name === 'design')
    expect(job, 'a pre-commit job named design').toBeDefined()
    expect(job.glob).toBe('DESIGN.md')
    expect(job.run).toContain('design.md lint')
  })

  it('lints DESIGN.md and diffs it against the base branch in CI', () => {
    const ci = parse(read('.github/workflows/ci.yml')) as { jobs: Record<string, Job> }
    const runs = Object.values(ci.jobs)
      .flatMap((job) => (job.steps ?? []).map((step) => step.run ?? ''))
      .join('\n')
    // CI calls the script rather than repeating the command, so there is one definition of what "lint" means.
    expect(runs).toContain('pnpm design:lint')
    expect(JSON.parse(read('package.json')).scripts['design:lint']).toBe('design.md lint DESIGN.md')
    expect(runs).toContain('design.md diff')
  })

  it('lets the check job write the design-diff comment, and nothing else write anything', () => {
    const ci = parse(read('.github/workflows/ci.yml'))
    expect(ci.permissions).toEqual({ contents: 'read' })
    expect(ci.jobs.check.permissions).toEqual({ contents: 'read', 'pull-requests': 'write' })
  })

  it('publishes the design system beside brand.css', () => {
    expect(existsSync(join(root, 'apps/web/public/brand.css'))).toBe(true)
    const web = JSON.parse(read('apps/web/package.json'))
    expect(web.scripts.prebuild, 'prebuild copies DESIGN.md into public/').toContain('DESIGN.md')
    const turbo = readJsonc('turbo.json')
    expect(turbo.tasks['@altshelf/web#build'].outputs.join(' ')).toContain('public/design.md')
  })

  // The copy is a build artefact, so it must not be committed — otherwise it silently goes stale against the root.
  it('keeps the published copy out of git', () => {
    expect(read('.gitignore')).toContain('apps/web/public/design.md')
  })

  it('refreshes the shadcn baseline through a script that strips local paths', () => {
    const ui = JSON.parse(read('packages/ui/package.json'))
    expect(ui.scripts['ui:baseline']).toBeTypeOf('string')
    expect(read('packages/ui/.shadcn-baseline.json')).not.toContain('resolvedPaths')
  })
})
