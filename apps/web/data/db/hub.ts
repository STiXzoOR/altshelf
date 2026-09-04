/**
 * The hub's reads, under their cache tags.
 *
 * Every one of these is `catalog`-tagged except a canonical app, which carries its own tag and one per carrying
 * source, and search, which is not cached at all — §7.2's table. A query string is not a tag, and a cached search
 * goes stale for one visitor and never for anyone else.
 *
 * Task 10 implements them. They throw until then, so the pages Phase C writes can be written against the
 * signatures before the queries exist.
 */
import type {
  CanonicalApp,
  CategoryCount,
  DirectoryPage,
  DirectoryQuery,
  HubNewsItem,
  SearchQuery,
  SearchResult,
  Shelf
} from '../hub-types.ts'
import type { VersionView } from '../types.ts'

const notImplemented = (): never => {
  throw new Error('not implemented')
}

export async function shelvesOf(): Promise<readonly Shelf[]> {
  return notImplemented()
}

export async function categoriesOf(): Promise<readonly CategoryCount[]> {
  return notImplemented()
}

export async function directoryOf(_query: DirectoryQuery): Promise<DirectoryPage> {
  return notImplemented()
}

export async function canonicalAppOf(_bundleId: string): Promise<CanonicalApp | null> {
  return notImplemented()
}

export async function versionsOf(_bundleId: string): Promise<readonly VersionView[]> {
  return notImplemented()
}

export async function newsOf(_limit: number): Promise<readonly HubNewsItem[]> {
  return notImplemented()
}

export async function searchOf(_query: SearchQuery): Promise<SearchResult> {
  return notImplemented()
}
