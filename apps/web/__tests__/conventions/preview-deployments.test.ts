import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

/**
 * Whether Vercel builds a preview for a push, by running the command it runs.
 *
 * `ignoreCommand` speaks in exit codes and backwards: 0 skips the build and 1 goes ahead with it. Reading the string
 * would not say which of the two a push gets, so each case is a push in a repository of its own.
 */
const root = join(import.meta.dirname, '../../../..')
const vercel = JSON.parse(readFileSync(join(root, 'apps/web/vercel.json'), 'utf8')) as { ignoreCommand: string }

const SKIPPED = 0
const BUILT = 1

let repository = ''

const git = (...args: string[]): string =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], {
    cwd: repository,
    encoding: 'utf8'
  }).trim()

/** Commits these files and answers with the commit. */
function push(...files: string[]): string {
  for (const file of files) {
    mkdirSync(dirname(join(repository, file)), { recursive: true })
    writeFileSync(join(repository, file), `${Math.random()}`)
  }
  git('add', '-A')
  git('commit', '-q', '-m', 'push')
  return git('rev-parse', 'HEAD')
}

/** Vercel runs the command in the project's directory, with the branch's last deployed commit if it has one. */
const decide = (previous: string | undefined): number | null =>
  spawnSync('sh', ['-c', vercel.ignoreCommand], {
    cwd: join(repository, 'apps/web'),
    env: { PATH: process.env['PATH'], NODE_ENV: 'test', VERCEL_GIT_PREVIOUS_SHA: previous }
  }).status

beforeEach(() => {
  repository = mkdtempSync(join(tmpdir(), 'preview-'))
  git('init', '-q')
})

afterEach(() => {
  rmSync(repository, { recursive: true, force: true })
})

describe('a push gets a preview only when it can change the site', () => {
  it('skips a push that touches only documents, workflows or changesets', () => {
    const previous = push('apps/web/page.tsx')
    push('docs/plans/a.md', '.github/workflows/ci.yml', '.changeset/a.md')
    expect(decide(previous)).toBe(SKIPPED)
  })

  it.each(['apps/web/page.tsx', 'packages/ui/button.tsx', 'pnpm-lock.yaml', 'DESIGN.md'])(
    'builds a push that touches %s',
    (file) => {
      const previous = push('apps/web/other.tsx')
      push(file, 'docs/a.md')
      expect(decide(previous)).toBe(BUILT)
    }
  )

  it('builds when a change to the site sits under a later change to the documents', () => {
    const previous = push('apps/web/page.tsx')
    push('apps/web/page.tsx')
    push('docs/a.md')
    expect(decide(previous)).toBe(BUILT)
  })

  it('builds the first push of a branch, which has nothing to compare with', () => {
    push('apps/web/page.tsx', 'docs/a.md')
    expect(decide(undefined)).toBe(BUILT)
    expect(decide('')).toBe(BUILT)
  })

  it('builds when the last deployed commit is not in the shallow clone', () => {
    push('apps/web/page.tsx')
    expect(decide('0123456789abcdef0123456789abcdef01234567')).toBe(BUILT)
  })
})
