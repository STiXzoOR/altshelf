/**
 * A source's apps, read from the database under their cache tags.
 *
 * An app page carries two tags, per spec §7.2: its own, so a new version of one app rebuilds one page, and its
 * source's, so a feed that replaced everything rebuilds all of them. Missing the second is the failure that looks
 * like a working site right up until a publisher renames something.
 */
import { cacheLife, cacheTag } from 'next/cache'
import type { Listing } from '@altshelf/constants/catalog'
import { apps } from '@altshelf/db/repository/apps'
import { sources } from '@altshelf/db/repository/sources'
import { versions } from '@altshelf/db/repository/versions'
import type { StoreFilter } from '@/modules/shell/preferences'
import { handle } from '../database.ts'
import { type AppDetail, toAppDetail, toListing, toVersionView, type VersionView } from '../types.ts'
import { scopeOf } from './store-scope.ts'

/** A source's listings — the ones the reader's store can install (ADR 0043) — by name. */
export async function listingsOf(slug: string, store: StoreFilter): Promise<readonly Listing[]> {
  'use cache'
  cacheTag(`source:${slug}`)
  cacheLife('hours')

  const db = handle()
  const source = await sources.bySlug(db, slug)
  if (source === undefined) {
    return []
  }
  // A source a reviewer flagged `nsfw` blurs the artwork of everything it carries. The flag is the source's, so
  // it is applied here rather than repeated on every row in the database. §9.
  const listings = (await apps.forSource(db, source.id, scopeOf(store))).map(toListing)
  return source.flags.includes('nsfw')
    ? listings.map((listing) => ({ ...listing, app: { ...listing.app, sensitive: true } }))
    : listings
}

export async function appOf(slug: string, bundleId: string): Promise<AppDetail | null> {
  'use cache'
  cacheTag(`app:${bundleId}`, `source:${slug}`)
  cacheLife('hours')

  const db = handle()
  const source = await sources.bySlug(db, slug)
  if (source === undefined) {
    return null
  }

  const app = await apps.byBundleId(db, source.id, bundleId)
  if (app === undefined) {
    return null
  }
  return toAppDetail(app, await versions.forApp(db, source.id, bundleId))
}

export async function versionsOf(slug: string, bundleId: string): Promise<readonly VersionView[]> {
  'use cache'
  cacheTag(`app:${bundleId}`, `source:${slug}`)
  cacheLife('hours')

  const db = handle()
  const source = await sources.bySlug(db, slug)
  if (source === undefined) {
    return []
  }
  return (await versions.forApp(db, source.id, bundleId)).map(toVersionView)
}
