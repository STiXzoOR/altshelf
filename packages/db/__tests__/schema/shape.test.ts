import { getTableConfig } from 'drizzle-orm/pg-core'
import { describe, expect, it } from 'vitest'
import { appsTable } from '../../src/schema/apps.ts'
import { catalogTable } from '../../src/schema/catalog.ts'
import { fetchLogTable } from '../../src/schema/fetch-log.ts'
import { imageHealthTable } from '../../src/schema/image-health.ts'
import { newsTable } from '../../src/schema/news.ts'
import { sourcesTable } from '../../src/schema/sources.ts'
import { versionsTable } from '../../src/schema/versions.ts'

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
  it('gives both a generated search column rather than a trigger', () => {
    expect(columnsOf(appsTable)).toContain('search')
    expect(columnsOf(catalogTable)).toContain('search')
  })

  it('records how many sources carry a catalog entry, so the app page can list them', () => {
    for (const column of ['canonical_source_id', 'source_ids', 'source_count', 'min_trust_rank', 'flags']) {
      expect(columnsOf(catalogTable), column).toContain(column)
    }
  })

  it('indexes what browse and search order by', () => {
    const indexes = indexesOf(catalogTable).join(' ')
    expect(indexes).toContain('search')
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
