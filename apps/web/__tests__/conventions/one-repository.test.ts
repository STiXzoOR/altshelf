import { existsSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { globSync } from 'tinyglobby'
import { describe, expect, it } from 'vitest'

/**
 * The sibling of `one-fetcher.test.ts`: that one keeps socket-opening in one place, this one keeps database access
 * in one place.
 *
 * Single-source mode has no database at all (spec §7.9), so a page that reads `@altshelf/db` is a page that cannot
 * exist in half the deployments — and it fails there at request time, on someone else's Vercel account, rather than
 * here. `data/repository.ts` is the seam with the two implementations behind it, and every page depends only on it.
 *
 * A review note would not hold this: the import that breaks it is one line in a page nobody re-reads.
 */
const web = join(import.meta.dirname, '../../')

/** Where the database may be reached from. */
const THE_DATA_LAYER = 'data'

/**
 * The one file outside the data layer that may hold a database handle.
 *
 * It is the cron entry point, which writes rather than renders: it creates the pooled driver, hands it to
 * `indexAll` and invalidates tags. Nothing it does is a read on behalf of a page, so the seam has nothing to offer
 * it — and routing a write through a read interface would be the worse shape.
 */
const THE_WRITER = 'app/api/cron/index/route.ts'

const files = globSync(
  [
    'app/**/*.{ts,tsx}',
    'components/**/*.{ts,tsx}',
    'data/**/*.{ts,tsx}',
    'hooks/**/*.{ts,tsx}',
    'lib/**/*.{ts,tsx}',
    'modules/**/*.{ts,tsx}'
  ],
  {
    cwd: web
  }
)

const importsDatabase = (file: string): boolean => /from ['"]@altshelf\/db/.test(readFileSync(join(web, file), 'utf8'))

describe('only the data layer knows the database', () => {
  it('has a data layer to know it', () => {
    expect(existsSync(join(web, THE_DATA_LAYER))).toBe(true)
  })

  it('scans the trees it guards', () => {
    expect(files.length).toBeGreaterThan(0)
  })

  it('has no importer of @altshelf/db outside the data layer and the cron route', () => {
    const offenders = files
      .filter((file) => importsDatabase(file))
      .map((file) => relative('.', file))
      .filter((file) => !file.startsWith(`${THE_DATA_LAYER}/`) && file !== THE_WRITER)

    expect(offenders).toEqual([])
  })
})
