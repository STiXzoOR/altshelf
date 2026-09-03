import type { Listing } from '@altshelf/constants/catalog'
import type { AppDetail, VersionView } from '../types.ts'

/** Implemented in Task 31, under `use cache` with the `source:<slug>` tag. */
export function listingsOf(_slug: string): Promise<readonly Listing[]> {
  throw new Error('not implemented')
}

/** Implemented in Task 31, under `use cache` with the `app:<bundleId>` and `source:<slug>` tags. */
export function appOf(_slug: string, _bundleId: string): Promise<AppDetail | null> {
  throw new Error('not implemented')
}

/** Implemented in Task 31. */
export function versionsOf(_slug: string, _bundleId: string): Promise<readonly VersionView[]> {
  throw new Error('not implemented')
}
