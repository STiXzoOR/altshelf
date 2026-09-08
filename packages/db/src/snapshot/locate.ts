import { existsSync } from 'node:fs'
import { createSnapshot } from './create.ts'
import { openSnapshot, type Snapshot } from './open.ts'

/**
 * The snapshot a run works on (ADR 0044).
 *
 * A run reads the one it wrote last time and writes the next: the file is the indexer's memory as much as the
 * site's catalogue, so a feed that is down today keeps yesterday's copy, and an etag survives between runs. When
 * there is no file yet — a first run, or a fresh clone — one is created, which is the same statement a snapshot is
 * always built from.
 */
export function requirePath(name = 'ALTSHELF_SNAPSHOT'): string {
  const path = process.env[name]
  if (path === undefined || path === '') {
    throw new Error(`${name} is not set`)
  }

  return path
}

/** Opens the snapshot for writing, creating it when this is the first run. */
export function openForWriting(path: string): Snapshot {
  return existsSync(path) ? openSnapshot(path, { readOnly: false }) : createSnapshot(path)
}
