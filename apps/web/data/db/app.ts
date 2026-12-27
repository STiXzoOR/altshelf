/**
 * A source's apps, read from the database under their cache tags.
 *
 * An app page carries two tags, per spec §7.2: its own, so a new version of one app rebuilds one page, and its
 * source's, so a feed that replaced everything rebuilds all of them. Missing the second is the failure that looks
 * like a working site right up until a publisher renames something.
 */
import type { Listing } from '@altshelf/constants/catalog'
import { apps } from '@altshelf/db/repository/apps'
import { catalog } from '@altshelf/db/repository/catalog'
import { sources } from '@altshelf/db/repository/sources'
import { versions } from '@altshelf/db/repository/versions'
import type { StoreFilter } from '@/modules/shell/preferences'
import { handle } from '../database.ts'
import { type AppDetail, toAppDetail, toListing, toVersionView, type VersionView } from '../types.ts'
import { isEmulator } from './hub/apps.ts'
import { scopeOf } from './store-scope.ts'

/** A source's listings — the ones the reader's store can install (ADR 0043) — by name. */
export async function listingsOf(slug: string, store: StoreFilter): Promise<readonly Listing[]> {
  const db = handle()
  const source = await sources.bySlug(db, slug)
  if (source === undefined) {
    return []
  }
  return (await apps.forSource(db, source.id, scopeOf(store))).map((app) => toListing(app, source))
}

export async function appOf(slug: string, bundleId: string): Promise<AppDetail | null> {
  const db = handle()
  const source = await sources.bySlug(db, slug)
  if (source === undefined) {
    return null
  }

  const app = await apps.byBundleId(db, source.id, bundleId)
  if (app === undefined) {
    return null
  }
  const [listed, entry] = await Promise.all([
    versions.forApp(db, source.id, bundleId),
    catalog.byBundleId(db, bundleId)
  ])

  return { ...toAppDetail(app, source, listed), isEmulator: entry !== undefined && isEmulator(entry) }
}

export async function versionsOf(slug: string, bundleId: string): Promise<readonly VersionView[]> {
  const db = handle()
  const source = await sources.bySlug(db, slug)
  if (source === undefined) {
    return []
  }
  return (await versions.forApp(db, source.id, bundleId)).map(toVersionView)
}
