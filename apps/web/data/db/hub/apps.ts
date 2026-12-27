/** One app across every source that carries it. */
import { apps } from '@altshelf/db/repository/apps'
import { catalog } from '@altshelf/db/repository/catalog'
import { sources } from '@altshelf/db/repository/sources'
import { versions } from '@altshelf/db/repository/versions'
import type { CatalogRow } from '@altshelf/db/schema/catalog'
import { handle } from '../../database.ts'
import type { CanonicalApp } from '../../hub-types.ts'
import { toAppDetail, toVersionView, type VersionView } from '../../types.ts'
import { lastReachedOf } from '../last-reached.ts'
import { toCarrierView, toCatalogListing, withRowBlur } from './listings.ts'

/** As Games lists them: an emulator is a game first. */
export const isEmulator = (entry: CatalogRow): boolean => entry.emulator && entry.category === 'games'

export async function canonicalAppOf(bundleId: string): Promise<CanonicalApp | null> {
  const db = handle()
  const entry = await catalog.byBundleId(db, bundleId)
  if (entry === undefined) {
    return null
  }

  const carriers = await catalog.carriers(db, bundleId)
  const canonical = carriers.find((carrier) => carrier.canonical) ?? carriers[0]
  if (canonical === undefined) {
    // Every source carrying it is blocked, which makes the app invisible rather than partly visible.
    return null
  }

  const row = await apps.byBundleId(db, canonical.source.id, bundleId)
  if (row === undefined) {
    // The catalogue row outlived the listing it was built from, which a recompute will correct. Falling back to
    // the catalogue's own thin view is better than a 404 on an app that exists.
    return {
      listing: toCatalogListing(entry),
      ...(entry.category === null ? {} : { category: entry.category }),
      localized: {},
      screenshots: [],
      versionCount: 0,
      privacy: {},
      isEmulator: isEmulator(entry),
      carriers: carriers.map((carrier) => toCarrierView(carrier, bundleId))
    }
  }

  const detail = toAppDetail(row, canonical.source, await versions.forApp(db, canonical.source.id, bundleId))

  const lastReachedAt = await lastReachedOf(db, canonical.source)

  return {
    listing: withRowBlur(detail.listing, entry),
    ...(entry.category === null ? {} : { category: entry.category }),
    ...(detail.description === undefined ? {} : { description: detail.description }),
    ...(detail.tint === undefined ? {} : { tint: detail.tint }),
    ...(detail.latest === undefined ? {} : { latest: detail.latest }),
    localized: detail.localized,
    screenshots: detail.screenshots,
    versionCount: detail.versionCount,
    privacy: detail.privacy,
    isEmulator: isEmulator(entry),
    ...(lastReachedAt === undefined ? {} : { lastReachedAt }),
    carriers: carriers.map((carrier) => toCarrierView(carrier, bundleId))
  }
}

export async function versionsOf(bundleId: string): Promise<readonly VersionView[]> {
  const db = handle()
  const entry = await catalog.byBundleId(db, bundleId)
  if (entry === undefined) {
    return []
  }

  const source = await sources.byId(db, entry.canonicalSourceId)
  if (source === undefined) {
    return []
  }

  return (await versions.forApp(db, source.id, bundleId)).map(toVersionView)
}
