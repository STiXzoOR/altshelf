import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { globSync } from 'tinyglobby'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

const root = join(import.meta.dirname, '../../../..')

/** Deliberately invalid input for the lint rules under test: linted, never type-checked. */
const FIXTURES = 'lint/__tests__/fixtures/**'
const GENERATED = ['**/node_modules/**', '**/.next/**', '**/dist/**', '**/storybook-static/**', '**/test-artifacts/**']

interface Manifest {
  scripts?: Record<string, string>
}

function manifestAt(path: string): Manifest {
  const manifest: Manifest = JSON.parse(readFileSync(join(root, path), 'utf8'))
  return manifest
}

const workspaces = globSync(
  ['apps/*/package.json', 'packages/*/package.json', 'tooling/*/package.json', 'lint/package.json'],
  {
    cwd: root
  }
)
  .map((path) => ({
    directory: path.replace('/package.json', ''),
    typecheck: manifestAt(path).scripts?.['typecheck']
  }))
  .filter((workspace) => workspace.typecheck !== undefined)

/** The files the compiler itself says it reads for a workspace, relative to the repository. */
function programOf(directory: string): string[] {
  const listed = execFileSync(join(root, 'node_modules/.bin/tsrs'), ['--noEmit', '--listFilesOnly'], {
    cwd: join(root, directory),
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024
  })
  return listed.split('\n').map((path) => relative(root, path))
}

describe('type checking', () => {
  it('finds the workspaces', () => {
    expect(workspaces.length).toBeGreaterThanOrEqual(10)
  })

  it.each(workspaces)('checks $directory with tsrs', (workspace) => {
    expect(workspace.typecheck).toMatch(/(^|&& )tsrs --pretty --noEmit$/)
  })

  it.each(workspaces)(
    'leaves no TypeScript file of $directory unchecked',
    (workspace) => {
      const written = globSync(`${workspace.directory}/**/*.{ts,tsx,mts,cts}`, {
        cwd: root,
        dot: true,
        ignore: [FIXTURES, ...GENERATED]
      })
      const program = new Set(programOf(workspace.directory))
      expect(written.filter((path) => !program.has(path))).toEqual([])
    },
    30_000
  )
})

interface TurboTask {
  cache?: boolean
  dependsOn?: string[]
  inputs?: string[]
}

interface TurboConfig {
  tasks: Record<string, TurboTask>
}

interface HookJob {
  name: string
  glob?: string
  run: string
}

interface Hooks {
  'pre-commit': { jobs: HookJob[] }
}

const read = (path: string): string => readFileSync(join(root, path), 'utf8')

const tasks = (JSON.parse(read('turbo.json').replaceAll(/^\s*\/\/.*$/gm, '')) as TurboConfig).tasks

/**
 * Next writes the props of every page as a type, and git ignores what it writes. Without those types the linter and the
 * compiler take each page's props for a value of no type, so a fresh clone would fail in three hundred places.
 */
describe('the types that Next generates', () => {
  it('are made anew each time, because Next then also clears what a stopped `next dev` left of a page that is gone', () => {
    expect(tasks['@altshelf/web#typegen']).toEqual({ cache: false })
  })

  it('are there before the compiler reads them', () => {
    expect(tasks['@altshelf/web#typecheck']?.dependsOn).toContain('typegen')
  })

  it.each(['lint:check', 'lint:fix'])('are there before %s reads them', (script) => {
    const manifest: Manifest = JSON.parse(read('package.json'))
    expect(manifest.scripts?.[script]).toMatch(/^pnpm typegen && oxlint /)
  })

  it('are there before the hook lints a file of the site', () => {
    const hooks: Hooks = parse(read('lefthook.yml'))
    const jobs = hooks['pre-commit'].jobs
    const names = jobs.map((job) => job.name)
    expect(jobs.find((job) => job.name === 'typegen')).toMatchObject({ glob: 'apps/web/**', run: 'pnpm typegen' })
    expect(names.indexOf('typegen')).toBeLessThan(names.indexOf('lint'))
  })
})

describe('a cached type check', () => {
  // `transit` is no script of any workspace. It only carries a change along the dependencies, and nothing waits for it.
  it.each(['typecheck', '@altshelf/web#typecheck'])('is run again when a workspace that %s reads changes', (task) => {
    expect(tasks[task]?.dependsOn).toContain('transit')
    expect(tasks['transit']).toEqual({ dependsOn: ['^transit'] })
  })

  it('is run again when the lint configuration changes, which two tests of the site import', () => {
    expect(tasks['@altshelf/web#typecheck']?.inputs).toContain('$TURBO_ROOT$/oxlint.config.ts')
  })
})

describe('the compiler', () => {
  it('reports code that nothing can reach, because the lint preset leaves that to it', () => {
    const base = JSON.parse(read('tooling/typescript/base.json')) as { compilerOptions: Record<string, unknown> }
    expect(base.compilerOptions['allowUnreachableCode']).toBe(false)
  })
})
