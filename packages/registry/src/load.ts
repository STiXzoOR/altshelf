/**
 * Reads the registry folder.
 *
 * Every failure here is thrown, not collected. A registry that half-loads is worse than one that does not load: the
 * site would render with a source silently missing and nothing would say which one. `altshelf registry lint` is the
 * tool that reports every problem at once; this is the one that refuses to hand a caller a partial registry.
 */
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import * as z from 'zod'
import { type RegistryEntry, registryEntrySchema } from './schema.ts'

/** The folder the site and the indexer read. Overridden only by tests and the seed generator. */
export const SOURCES_DIR = join(import.meta.dirname, '../registry/sources')

export class RegistryFileError extends Error {
  readonly file: string

  constructor(file: string, detail: string) {
    super(`${file}: ${detail}`)
    this.name = 'RegistryFileError'
    this.file = file
  }
}

function parseEntry(file: string, contents: string): RegistryEntry {
  let raw: unknown
  try {
    raw = JSON.parse(contents)
  } catch (error) {
    throw new RegistryFileError(file, error instanceof Error ? error.message : 'is not JSON')
  }

  const result = registryEntrySchema.safeParse(raw)
  if (!result.success) {
    throw new RegistryFileError(file, z.prettifyError(result.error))
  }

  // The filename is the slug is the public URL. If they disagree, one of the two is a typo, and choosing a winner
  // here would either move a live page or leave a file nobody can find from the path it serves.
  if (file !== `${result.data.slug}.json`) {
    throw new RegistryFileError(file, `slug is "${result.data.slug}", so the file must be "${result.data.slug}.json"`)
  }

  return result.data
}

export async function loadRegistry(dir: string = SOURCES_DIR): Promise<RegistryEntry[]> {
  const names = (await readdir(dir)).filter((name) => name.endsWith('.json')).toSorted()

  const entries = await Promise.all(
    names.map(async (name) => parseEntry(name, await readFile(join(dir, name), 'utf8')))
  )

  // readdir's order is the filesystem's, and POSIX does not promise one. Sorting here is what makes a caller's
  // output reproducible on another machine.
  return entries.toSorted((left, right) => left.slug.localeCompare(right.slug))
}
