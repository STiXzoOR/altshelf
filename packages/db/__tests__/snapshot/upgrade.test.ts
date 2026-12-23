import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { createSnapshot } from '../../src/snapshot/create.ts'
import { openForWriting } from '../../src/snapshot/locate.ts'
import { upgradeSnapshot } from '../../src/snapshot/upgrade.ts'

/** Every table with its columns, as SQLite describes them. */
const shapeOf = (path: string): Record<string, string[]> => {
  const file = new DatabaseSync(path, { readOnly: true })
  const tables = file.prepare("select name from sqlite_master where type = 'table' order by name").all()
  const shape = Object.fromEntries(
    tables.map((table) => [
      String(table['name']),
      file
        .prepare('select name from pragma_table_info(?) order by name')
        .all(String(table['name']))
        .map((column) => String(column['name']))
    ])
  )
  file.close()
  return shape
}

/**
 * A snapshot an earlier release wrote: today's, without a table and a column it has gained since. The published
 * file outlives the code that wrote it, and both the next run and the next build open it.
 */
const olderSnapshot = (): string => {
  const path = join(mkdtempSync(join(tmpdir(), 'altshelf-upgrade-')), 'older.db')
  createSnapshot(path)
  const file = new DatabaseSync(path)
  file.exec('drop table category_overrides')
  file.exec('alter table apps drop column beta')
  file.exec(
    "insert into sources (id, slug, url, trust, etag, last_modified, content_hash) values ('a.example', 'a', 'https://a.example', 'community', 'W/one', 'Tue', 'hash')"
  )
  file.exec("insert into apps (source_id, bundle_id, name) values ('a.example', 'com.a', 'A')")
  file.close()
  return path
}

describe('upgradeSnapshot', () => {
  it('gives an older snapshot every table and column a new one has, and keeps its rows', () => {
    const path = olderSnapshot()
    const current = join(mkdtempSync(join(tmpdir(), 'altshelf-upgrade-')), 'current.db')
    createSnapshot(current)

    upgradeSnapshot(path)

    expect(shapeOf(path)).toEqual(shapeOf(current))
    const file = new DatabaseSync(path, { readOnly: true })
    expect({ ...file.prepare('select name, beta from apps').get() }).toEqual({ name: 'A', beta: 0 })
    file.close()
  })

  // The feed's column is empty until the feed is read again, and an unchanged feed would answer 304 for ever.
  it('forgets what each feed last answered when a feed’s own table gained a column, and only then', () => {
    const validators = (path: string) => {
      const file = new DatabaseSync(path, { readOnly: true })
      const row = { ...file.prepare('select etag, last_modified, content_hash from sources').get() }
      file.close()
      return row
    }
    const path = olderSnapshot()
    upgradeSnapshot(path)
    expect(validators(path)).toEqual({ etag: null, last_modified: null, content_hash: null })

    const file = new DatabaseSync(path)
    file.exec("update sources set etag = 'W/two', last_modified = 'Wed', content_hash = 'hash-two'")
    file.exec('alter table catalog drop column emulator')
    file.close()
    upgradeSnapshot(path)
    expect(validators(path)).toEqual({ etag: 'W/two', last_modified: 'Wed', content_hash: 'hash-two' })
  })

  it('happens when a run opens the snapshot it wrote last time', async () => {
    const path = olderSnapshot()
    openForWriting(path)
    expect(shapeOf(path)).toHaveProperty('category_overrides')
  })
})
