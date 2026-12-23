import { sql } from 'drizzle-orm'
import { getTableConfig } from 'drizzle-orm/sqlite-core'
import { describe, expect, it } from 'vitest'
import { appStoreFactsTable } from '../../src/schema/app-store-facts.ts'
import { appsTable } from '../../src/schema/apps.ts'
import { catalogTable } from '../../src/schema/catalog.ts'
import { categoryOverridesTable } from '../../src/schema/category-overrides.ts'
import { emulatorOverridesTable } from '../../src/schema/emulator-overrides.ts'
import { fetchLogTable } from '../../src/schema/fetch-log.ts'
import { imageHealthTable } from '../../src/schema/image-health.ts'
import { newsTable } from '../../src/schema/news.ts'
import { sourcesTable } from '../../src/schema/sources.ts'
import { versionsTable } from '../../src/schema/versions.ts'
import { withTestDb } from '../../src/test.ts'

type AnyTable = Parameters<typeof getTableConfig>[0]

const keyOf = (table: AnyTable): string[] =>
  getTableConfig(table)
    .primaryKeys.flatMap((key) => key.columns.map((column) => column.name))
    .toSorted()

const columnsOf = (table: AnyTable): string[] => getTableConfig(table).columns.map((column) => column.name)

const indexesOf = (table: AnyTable): string[] => getTableConfig(table).indexes.map((index) => index.config.name ?? '')

describe('primary keys', () => {
  // A bundle id is only unique within a source. Milestone 2's corpus found 545 duplicate bundle ids inside a single
  // feed, and several feeds carrying an app another feed also carries — so `bundle_id` alone would lose rows.
  it('keys apps by source and bundle id', () => {
    expect(keyOf(appsTable)).toEqual(['bundle_id', 'source_id'])
  })

  // Feeds reuse a version string across builds, so version alone collides.
  it('keys versions by source, bundle, version and build', () => {
    expect(keyOf(versionsTable)).toEqual(['build', 'bundle_id', 'source_id', 'version'])
  })

  it('keys news by source and identifier', () => {
    expect(keyOf(newsTable)).toEqual(['identifier', 'source_id'])
  })
})

describe('sources', () => {
  it('carries the registry fields, the fetched metadata and the health columns', () => {
    const columns = columnsOf(sourcesTable)
    for (const column of [
      'id',
      'slug',
      'url',
      'trust',
      'flags',
      'origins',
      'blocked',
      'name',
      'subtitle',
      'description',
      'icon_url',
      'header_url',
      'tint',
      'website',
      'patreon_url',
      'featured_apps',
      'feed_nsfw',
      'kind',
      'app_count',
      'localized',
      'status',
      'error',
      'consecutive_failures',
      'next_fetch_at',
      'last_fetched_at',
      'last_changed_at',
      'etag',
      'last_modified',
      'content_hash',
      'bytes',
      'duration_ms'
    ]) {
      expect(columns, column).toContain(column)
    }
  })

  // The indexer asks for the most overdue sources on every run, so this is the one index the cron depends on.
  it('indexes next_fetch_at, which is what the run selects on', () => {
    expect(indexesOf(sourcesTable).join(' ')).toContain('next_fetch_at')
  })

  it('starts a source at never-fetched rather than pretending it succeeded', () => {
    const status = getTableConfig(sourcesTable).columns.find((column) => column.name === 'status')
    expect(status?.default).toBe('never')
  })
})

describe('apps and catalog', () => {
  // The generated `tsvector` went with Postgres (ADR 0044). Search is the `catalog_fts` table beside the catalogue,
  // which the schema's own SQL creates and its triggers keep true, so neither table carries a search column.
  it('carries no search column, because the index is a table of its own', () => {
    expect(columnsOf(appsTable)).not.toContain('search')
    expect(columnsOf(catalogTable)).not.toContain('search')
  })

  it('records how many sources carry a catalog entry, so the app page can list them', () => {
    for (const column of ['canonical_source_id', 'source_ids', 'source_count', 'min_trust_rank', 'flags']) {
      expect(columnsOf(catalogTable), column).toContain(column)
    }
  })

  it('indexes what browse orders by', () => {
    const indexes = indexesOf(catalogTable).join(' ')
    expect(indexes).toContain('latest_date')
    expect(indexes).toContain('category')
  })
})

describe('fetch_log and image_health', () => {
  it('records one row per fetch, whether or not anything changed', () => {
    for (const column of ['source_id', 'at', 'status', 'http_status', 'bytes', 'duration_ms', 'warnings', 'changed']) {
      expect(columnsOf(fetchLogTable), column).toContain(column)
    }
  })

  it('keys image health by URL, because the same image is served by many sources', () => {
    expect(columnsOf(imageHealthTable)).toContain('url')
    expect(columnsOf(imageHealthTable)).toContain('checked_at')
  })
})

describe('the schema and the SQL that creates it', () => {
  // Two hand-written descriptions of one shape: the Drizzle tables the queries are built from, and the SQL a
  // snapshot is created with. A column in one and not the other is a query that fails only in production.
  it('creates every column each table declares, and no others', async () => {
    await withTestDb(async (db) => {
      for (const table of [
        sourcesTable,
        appsTable,
        catalogTable,
        newsTable,
        versionsTable,
        fetchLogTable,
        imageHealthTable,
        categoryOverridesTable,
        appStoreFactsTable,
        emulatorOverridesTable
      ]) {
        const name = getTableConfig(table).name
        const info = await db.all<[number, string]>(sql`select cid, name from pragma_table_info(${name})`)
        expect(info.map(([, column]) => column).toSorted(), name).toEqual(columnsOf(table).toSorted())
      }
    })
  })
})
