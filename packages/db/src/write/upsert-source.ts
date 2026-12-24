/**
 * Everything one indexed source writes.
 *
 * Two rules shape it. An unchanged content hash skips the whole body — a source that has not changed must not have
 * its `last_changed_at` moved, because that is what the storefront shows as "updated". And the write is a replace
 * rather than an insert-or-update: an upsert that only ever adds leaves an app on the site after the source has
 * stopped carrying it, which is the failure nobody notices until a maintainer asks why their removed app is still
 * listed.
 *
 * The feed is de-duplicated on the way in. Feeds are not well-formed data: milestone 2's corpus counted 545
 * duplicate bundle ids inside a single source, and production turned up a feed carrying two news items sharing one
 * identifier. Each collides with a composite primary key and would abort the write. First occurrence wins, which is
 * what the clients themselves do.
 *
 * It is not a transaction: a run writes several sources at once over one connection. So the hash and the validators,
 * which say that a feed has been written, are taken away first and saved last. A write that stops halfway is then done
 * again by the next run.
 *
 * A row with no hash but a date of its last change is one an upgrade has asked to read again (`snapshot/upgrade.ts`).
 * It is rewritten, and it keeps its date, because what changed is this project and not the source.
 *
 * Registry facts are written on every run regardless of the hash. A reviewer raising a source's trust should take
 * effect on the next run, not whenever the publisher happens to edit their feed.
 */
import { eq } from 'drizzle-orm'
import { appKinds } from '@altshelf/core/kinds'
import type { ParseResult } from '@altshelf/core/parse'
import type { App, Patreon } from '@altshelf/core/schema'
import type { Db } from '../database.ts'
import { appsTable } from '../schema/apps.ts'
import { newsTable } from '../schema/news.ts'
import { sourcesTable } from '../schema/sources.ts'
import { versionsTable } from '../schema/versions.ts'

export interface SourceFacts {
  id: string
  slug: string
  url: string
  trust: 'official' | 'developer' | 'community' | 'unverified'
  flags: ('nsfw' | 'tweaked' | 'jailbreak')[]
  origins: string[]
  blocked: boolean
  group?: string
  contentHash: string
  etag: string | null
  lastModified: string | null
  bytes: number
  durationMs: number
  fetchedAt: Date
}

export interface UpsertResult {
  changed: boolean
  appCount: number
}

/**
 * What `apps.patreon` holds. The link and the terms are kept apart because empty terms mean something: any paying patron
 * may have the app. A link alone asks for nothing.
 */
interface PatreonColumn {
  url?: string
  terms?: Patreon
}

/** Keeps the first item for each key, in order. */
function firstByKey<T>(items: readonly T[], keyOf: (item: T) => string): T[] {
  const seen = new Set<string>()
  const kept: T[] = []
  for (const item of items) {
    const key = keyOf(item)
    if (!seen.has(key)) {
      seen.add(key)
      kept.push(item)
    }
  }
  return kept
}

const toDate = (value: string | undefined): Date | null => {
  if (value === undefined) {
    return null
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** The campaign's link and what it asks for, or `null` for an app that mentions neither. */
const patreonOf = (app: App): PatreonColumn | null =>
  app.patreonURL === undefined && app.patreon === undefined
    ? null
    : {
        ...(app.patreonURL === undefined ? {} : { url: app.patreonURL }),
        ...(app.patreon === undefined ? {} : { terms: app.patreon })
      }

export async function upsertSource(db: Db, facts: SourceFacts, parsed: ParseResult): Promise<UpsertResult> {
  const existing = await db
    .select({ contentHash: sourcesTable.contentHash, lastChangedAt: sourcesTable.lastChangedAt })
    .from(sourcesTable)
    .where(eq(sourcesTable.id, facts.id))
    .limit(1)

  const changed = existing[0]?.contentHash !== facts.contentHash
  const isReread = existing[0]?.contentHash === null && existing[0].lastChangedAt !== null

  const registry = {
    slug: facts.slug,
    url: facts.url,
    trust: facts.trust,
    flags: facts.flags,
    origins: facts.origins,
    blocked: facts.blocked,
    groupName: facts.group ?? null
  }

  const health = {
    status: 'ok' as const,
    error: null,
    consecutiveFailures: 0,
    lastFetchedAt: facts.fetchedAt,
    bytes: facts.bytes,
    durationMs: facts.durationMs
  }

  const written = { contentHash: facts.contentHash, etag: facts.etag, lastModified: facts.lastModified }
  const unwritten = { contentHash: null, etag: null, lastModified: null }

  const body = changed
    ? {
        name: parsed.source.name,
        subtitle: parsed.source.subtitle ?? null,
        description: parsed.source.description ?? null,
        iconUrl: parsed.source.iconURL ?? null,
        headerUrl: parsed.source.headerURL ?? null,
        tint: parsed.source.tintColor ?? null,
        website: parsed.source.website ?? null,
        patreonUrl: parsed.source.patreonURL ?? null,
        featuredApps: parsed.source.featuredApps ?? [],
        feedNsfw: parsed.source.nsfw ?? false,
        appCount: firstByKey(parsed.apps, (candidate) => candidate.bundleIdentifier).length,
        localized: parsed.source.localized ?? null,
        ...unwritten,
        ...(isReread ? {} : { lastChangedAt: facts.fetchedAt })
      }
    : written

  await db
    .insert(sourcesTable)
    .values({ id: facts.id, ...registry, ...health, ...body })
    .onConflictDoUpdate({ target: sourcesTable.id, set: { ...registry, ...health, ...body } })

  if (!changed) {
    return { changed: false, appCount: parsed.apps.length }
  }

  // Replace rather than merge. Deleting first is what removes an app the feed has dropped, and the versions and
  // news rows go with it through the cascade on their foreign key.
  await db.delete(appsTable).where(eq(appsTable.sourceId, facts.id))
  await db.delete(versionsTable).where(eq(versionsTable.sourceId, facts.id))
  await db.delete(newsTable).where(eq(newsTable.sourceId, facts.id))

  for (const app of firstByKey(parsed.apps, (candidate) => candidate.bundleIdentifier)) {
    const latest = app.versions[0]
    await db.insert(appsTable).values({
      sourceId: facts.id,
      bundleId: app.bundleIdentifier,
      marketplaceId: app.marketplaceID ?? null,
      name: app.name,
      subtitle: app.subtitle ?? null,
      developer: app.developerName ?? null,
      description: app.localizedDescription ?? null,
      iconUrl: app.iconURL ?? null,
      tint: app.tintColor ?? null,
      category: app.category,
      screenshots: app.screenshots,
      permissions: app.appPermissions ?? null,
      beta: app.beta ?? false,
      patreon: patreonOf(app),
      // Derived from each version's address, not read from its `kind` alone: the parser sets that only where the feed
      // says it or the address leaves it open. When it was read alone, every app carried no kind at all and the reader's store
      // (ADR 0043) filtered the catalogue down to nothing (2026-09-07).
      kinds: [...appKinds(app)],
      latestVersion: latest?.version ?? null,
      latestDate: toDate(latest?.date),
      minOs: latest?.minOSVersion ?? null,
      size: latest?.size ?? null,
      localized: app.localized ?? null
    })

    const versions = firstByKey(app.versions, (version) => `${version.version}\u0000${version.buildVersion ?? ''}`)

    for (const [position, version] of versions.entries()) {
      await db.insert(versionsTable).values({
        sourceId: facts.id,
        bundleId: app.bundleIdentifier,
        version: version.version,
        build: version.buildVersion ?? '',
        date: toDate(version.date),
        notes: version.localizedDescription ?? null,
        downloadUrl: version.downloadURL,
        assetUrls: version.assetURLs ?? null,
        size: version.size,
        minOs: version.minOSVersion ?? null,
        maxOs: version.maxOSVersion ?? null,
        sha256: version.sha256 ?? null,
        kind: version.kind ?? null,
        position
      })
    }
  }

  for (const item of firstByKey(parsed.news, (candidate) => candidate.identifier)) {
    await db.insert(newsTable).values({
      sourceId: facts.id,
      identifier: item.identifier,
      date: toDate(item.date),
      title: item.title,
      caption: item.caption ?? null,
      tint: item.tintColor ?? null,
      imageUrl: item.imageURL ?? null,
      url: item.url ?? null,
      appBundleId: item.appID ?? null,
      notify: item.notify ?? false
    })
  }

  await db.update(sourcesTable).set(written).where(eq(sourcesTable.id, facts.id))

  return { changed: true, appCount: parsed.apps.length }
}
