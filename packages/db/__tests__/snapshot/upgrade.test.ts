import { mkdtempSync, statSync, writeFileSync } from 'node:fs'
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

/** What the only feed in `olderSnapshot` last answered. */
const validatorsOf = (path: string) => {
  const file = new DatabaseSync(path, { readOnly: true })
  const row = { ...file.prepare('select etag, last_modified, content_hash from sources').get() }
  file.close()
  return row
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
    const path = olderSnapshot()
    upgradeSnapshot(path)
    expect(validatorsOf(path)).toEqual({ etag: null, last_modified: null, content_hash: null })

    const file = new DatabaseSync(path)
    file.exec("update sources set etag = 'W/two', last_modified = 'Wed', content_hash = 'hash-two'")
    file.exec('alter table catalog drop column emulator')
    file.close()
    upgradeSnapshot(path)
    expect(validatorsOf(path)).toEqual({ etag: 'W/two', last_modified: 'Wed', content_hash: 'hash-two' })
  })

  // An empty list would say the app has no labels, and a mature app would lose its blur until the next run.
  it('leaves an app’s labels undecided, not empty, when it adds the column', () => {
    const path = olderSnapshot()
    const file = new DatabaseSync(path)
    file.exec('alter table catalog drop column labels')
    file.exec(
      `insert into catalog (bundle_id, canonical_source_id, name, flags) values ('com.a', 'a.example', 'A', '["nsfw"]')`
    )
    file.close()

    upgradeSnapshot(path)

    expect(shapeOf(path)['catalog']).toContain('labels')
    const upgraded = new DatabaseSync(path, { readOnly: true })
    expect({ ...upgraded.prepare('select labels, flags from catalog').get() }).toEqual({
      labels: null,
      flags: '["nsfw"]'
    })
    upgraded.close()
  })

  // Half an upgrade would never be finished: the next one finds the column there and does not clear the validators, so
  // the unchanged feeds answer 304 and the column stays empty with nothing to say why.
  it('leaves nothing behind when it is interrupted, so the next one does all of it', () => {
    const path = olderSnapshot()
    const before = shapeOf(path)
    const file = new DatabaseSync(path)
    file.exec("create trigger interrupt before update on sources begin select raise(abort, 'interrupted'); end")

    expect(() => upgradeSnapshot(path)).toThrow('interrupted')
    expect(shapeOf(path)).toEqual(before)
    expect(validatorsOf(path)).toEqual({ etag: 'W/one', last_modified: 'Tue', content_hash: 'hash' })

    file.exec('drop trigger interrupt')
    file.close()
    upgradeSnapshot(path)
    expect(shapeOf(path)['apps']).toContain('beta')
    expect(shapeOf(path)).toHaveProperty('category_overrides')
    expect(validatorsOf(path)).toEqual({ etag: null, last_modified: null, content_hash: null })
  })

  // SQLite opens a 0-byte file as an empty database. A download that went wrong leaves one, and a run that started from
  // it would publish a catalogue without every source that happens to be offline.
  it('refuses a 0-byte file, and leaves it as it was', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'altshelf-upgrade-')), 'empty.db')
    writeFileSync(path, '')

    expect(() => upgradeSnapshot(path)).toThrow(/is empty, not a snapshot/)
    expect(() => openForWriting(path)).toThrow(/is empty, not a snapshot/)
    expect(statSync(path).size).toBe(0)
  })

  it('happens when a run opens the snapshot it wrote last time', async () => {
    const path = olderSnapshot()
    openForWriting(path)
    expect(shapeOf(path)).toHaveProperty('category_overrides')
  })
})
