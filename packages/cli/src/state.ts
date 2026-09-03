/**
 * `state/<name>.json` - what a command remembers between runs.
 *
 * It is committed, so a link check or a sync run leaves a record a reviewer can read in the diff rather than a log
 * that scrolls away in a workflow.
 */
import type { Io } from './io.ts'

const file = (io: Io, name: string): string => `${io.cwd}/state/${name}.json`

export async function readState<T>(io: Io, name: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await io.fs.readText(file(io, name))) as T
  } catch {
    return fallback
  }
}

export async function writeState(io: Io, name: string, data: unknown): Promise<string> {
  await io.fs.mkdir(`${io.cwd}/state`)
  await io.fs.write(file(io, name), `${JSON.stringify(data, null, 2)}\n`)
  return `state/${name}.json`
}

/** Newest first, capped, so the file stays reviewable instead of growing without limit. */
export async function appendLog<T>(io: Io, name: string, entries: readonly T[], max = 100): Promise<T[]> {
  const existing = await readState<T[]>(io, name, [])
  const next = [...entries, ...existing].slice(0, max)
  await writeState(io, name, next)
  return next
}
