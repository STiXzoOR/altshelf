/**
 * Refreshes `.shadcn-baseline.json`, the snapshot `pnpm ui:diff` compares the vendored components against.
 *
 * `shadcn info --json` includes a `resolvedPaths` block of absolute paths from whichever machine ran it. This
 * repository is destined to be public, and a committed home directory is a leak, so the block is stripped on every
 * refresh rather than by hand afterwards — a manual step is one that eventually does not happen.
 */
import { execFile } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { promisify } from 'node:util'

const run = promisify(execFile)

/**
 * Removes every `resolvedPaths` block, at any depth. Returns a new value; the input is not modified.
 */
export function stripLocalPaths<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item: unknown) => stripLocalPaths(item)) as T
  }
  if (value === null || typeof value !== 'object') {
    return value
  }
  const cleaned: Record<string, unknown> = {}
  for (const [key, nested] of Object.entries(value)) {
    if (key === 'resolvedPaths') {
      continue
    }
    cleaned[key] = stripLocalPaths(nested)
  }
  return cleaned as T
}

export async function refreshBaseline(baselinePath: string, cwd: string): Promise<void> {
  const info = await run('pnpm', ['exec', 'shadcn', 'info', '--json'], { cwd, maxBuffer: 16 * 1024 * 1024 })
  const stripped = stripLocalPaths<unknown>(JSON.parse(info.stdout))
  writeFileSync(baselinePath, `${JSON.stringify(stripped, null, 2)}\n`)
  // The baseline is committed and read in review, so it is formatted like every other JSON file here. Without this
  // the formatter and this script would rewrite each other on every run.
  await run('pnpm', ['exec', 'oxfmt', baselinePath], { cwd })
}

if (process.argv[1]?.endsWith('shadcn-baseline.ts')) {
  const packageRoot = new URL('../', import.meta.url).pathname
  await refreshBaseline(`${packageRoot}.shadcn-baseline.json`, packageRoot)
  console.log('refreshed .shadcn-baseline.json (resolvedPaths stripped)')
}
