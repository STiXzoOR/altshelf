import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { globSync } from 'tinyglobby'
import { describe, expect, it } from 'vitest'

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
