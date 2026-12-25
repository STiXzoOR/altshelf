/**
 * Reports which vendored components have drifted from the shadcn registry, ignoring formatting.
 *
 * `pnpm ui:diff` alone cannot answer this. The registry ships prettier's output — double quotes, its own import
 * order, its own wrapping — and this repository formats with oxfmt, so a raw diff flags every
 * component on every run and the signal is lost entirely. Both sides are therefore passed through the same import
 * sort and formatter before being compared, which leaves only the divergence a reviewer would care about.
 *
 * §8.1 requires this on pull requests that touch `src/components/`, and drift without a matching
 * `docs/ui-drift/<component>.md` entry is a failure: the ledger is the record, and a ledger nobody is forced to
 * write rots.
 *
 * Usage: `node scripts/ui-drift.ts [component…]` — with no arguments, every installed component.
 */
import { execFile } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { promisify, stripVTControlCharacters } from 'node:util'

const run = promisify(execFile)

const packageRoot = new URL('../', import.meta.url).pathname
const repoRoot = new URL('../../../', import.meta.url).pathname

/**
 * Components we author rather than install; the registry knows nothing about them, and asking it would fail.
 * `vendored-components.test.ts` holds the same list and asserts the two agree.
 */
const HAND_WRITTEN = new Set([
  'autocomplete',
  'close-mark',
  'icon',
  'responsive-alert-dialog',
  'responsive-dialog',
  'responsive-popover-content',
  'responsive-popover'
])

/**
 * Recovers `path → content` from `shadcn add <name> --view`, which prints each file inside box drawing.
 *
 * A header line is `├ <path> (overwrite) N lines`; content lines that follow are prefixed with `│ │ `, and the
 * box closes on `│ └`. Trailing blank lines inside the box are the CLI's padding, not the file's.
 */
export function parseView(stdout: string): Map<string, string> {
  const files = new Map<string, string>()
  let path: string | null = null
  let lines: string[] = []

  for (const raw of stripVTControlCharacters(stdout).split('\n')) {
    const header = /^├ (\S+\.tsx?) \(/.exec(raw)
    if (header?.[1]) {
      path = header[1]
      lines = []
      continue
    }
    if (path === null) {
      continue
    }
    if (raw.startsWith('│ └')) {
      files.set(path, lines.join('\n').replace(/\n+$/, ''))
      path = null
      continue
    }
    if (raw.startsWith('│ │')) {
      lines.push(raw.slice(4))
    }
  }

  return files
}

/** The drifted components with no ledger file, which is what makes the check fail. */
/**
 * The registry's import specifiers as the package writes them.
 *
 * `shadcn add --view` resolves the component aliases from `components.json` but leaves the utils alias as the bare
 * `cn` the registry source carries, so a file compared as viewed differs from every vendored file on its first
 * line. The comparison is code against code once the alias is the package's own path.
 */
const REGISTRY_ALIASES: ReadonlyArray<readonly [RegExp, string]> = [
  [/from (['"])cn\1/g, 'from $1@altshelf/ui/lib/utils$1']
]

export function resolveAliases(source: string): string {
  return REGISTRY_ALIASES.reduce((text, [pattern, path]) => text.replace(pattern, path), source)
}

export function missingLedgerEntries(drifted: string[], recorded: Set<string>): string[] {
  return drifted.filter((name) => !recorded.has(name))
}

/** Every component installed from the registry, by name. */
export function installedComponents(): string[] {
  return readdirSync(join(packageRoot, 'src/components'))
    .filter((file) => file.endsWith('.tsx'))
    .map((file) => file.replace(/\.tsx$/, ''))
    .filter((name) => !HAND_WRITTEN.has(name))
    .sort()
}

/** The components `docs/ui-drift/` has an entry for. */
export function recordedComponents(): Set<string> {
  return new Set(
    readdirSync(join(repoRoot, 'docs/ui-drift'))
      .filter((file) => file.endsWith('.md') && file !== 'README.md')
      .map((file) => file.replace(/\.md$/, ''))
  )
}

/**
 * Both sides go through the same two passes the repository applies to its own source: oxlint's import sort, then
 * oxfmt. The sort matters as much as the formatting — the registry ships its imports in authoring order and
 * `pnpm lint:fix` reorders ours, which on its own makes nearly every component look changed.
 *
 * The scratch directory lives inside the repository because oxlint resolves `oxlint.config.ts` from the file's own
 * path, and a file in the system temp directory would be linted with default rules.
 */
async function normalise(source: string, name: string, scratch: string): Promise<string> {
  const path = join(scratch, `${name}.tsx`)
  writeFileSync(path, source)
  // oxlint exits non-zero on any remaining diagnostic, which is not this script's concern.
  await run('pnpm', ['exec', 'oxlint', '--fix', path], { cwd: repoRoot }).catch(() => undefined)
  await run('pnpm', ['exec', 'oxfmt', path], { cwd: repoRoot })
  return readFileSync(path, 'utf8')
}

/** The components whose vendored copy differs from the registry by more than formatting. */
export async function drifted(names: string[]): Promise<string[]> {
  const scratch = mkdtempSync(join(repoRoot, '.ui-drift-'))
  const out: string[] = []

  for (const name of names) {
    const view = await run('pnpm', ['exec', 'shadcn', 'add', name, '--view'], {
      cwd: packageRoot,
      maxBuffer: 16 * 1024 * 1024
    })
    const registry = parseView(view.stdout).get(`src/components/${name}.tsx`)
    if (registry === undefined) {
      continue
    }
    const local = readFileSync(join(packageRoot, `src/components/${name}.tsx`), 'utf8')
    if (
      (await normalise(resolveAliases(registry), `${name}-registry`, scratch)) !==
      (await normalise(local, `${name}-local`, scratch))
    ) {
      out.push(name)
    }
  }

  rmSync(scratch, { recursive: true, force: true })
  return out
}

if (process.argv[1]?.endsWith('ui-drift.ts')) {
  const names = process.argv.slice(2).length > 0 ? process.argv.slice(2) : installedComponents()
  const changed = await drifted(names)
  const missing = missingLedgerEntries(changed, recordedComponents())

  for (const name of changed) {
    console.log(`drifted: ${name}${missing.includes(name) ? '  (no docs/ui-drift entry)' : ''}`)
  }
  if (changed.length === 0) {
    console.log('no component has drifted from the registry')
  }
  if (missing.length > 0) {
    console.error(
      `\n${missing.length} component(s) drifted with no ledger entry. Write docs/ui-drift/<component>.md for each, and add the row to docs/ui-drift/README.md.`
    )
    process.exit(1)
  }
}
