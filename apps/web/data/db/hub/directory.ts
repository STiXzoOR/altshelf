/** The list of sources. */
import type { SourceView } from '@altshelf/constants/catalog'
import { sources } from '@altshelf/db/repository/sources'
import type { StoreFilter } from '@/modules/shell/preferences'
import { handle } from '../../database.ts'
import { DIRECTORY_PAGE_SIZE, type DirectoryPage, type DirectoryQuery } from '../../hub-types.ts'
import { toSourceView } from '../../types.ts'
import { scopeOf } from '../store-scope.ts'

/** The sources Apps shows, which offers no Add: one the store refuses is among them. */
export async function topSourcesOf(limit: number, store: StoreFilter): Promise<readonly SourceView[]> {
  return (await sources.top(handle(), limit, undefined, scopeOf(store))).map(toSourceView)
}

export async function directoryOf(query: DirectoryQuery, store: StoreFilter): Promise<DirectoryPage> {
  const db = handle()
  const scope = scopeOf(store)
  const filter = {
    ...(query.trust === undefined ? {} : { trust: query.trust }),
    ...(query.query === undefined ? {} : { query: query.query }),
    ...(scope === undefined ? {} : { kinds: scope.kinds })
  }
  const [rows, total] = await Promise.all([
    sources.directory(db, {
      ...filter,
      isTiered: query.isTiered === true,
      limit: DIRECTORY_PAGE_SIZE,
      offset: Math.max(0, query.page - 1) * DIRECTORY_PAGE_SIZE
    }),
    sources.directoryTotal(db, filter)
  ])

  return { sources: rows.map(toSourceView), total }
}

export async function directoryTotalOf(store: StoreFilter): Promise<number> {
  const scope = scopeOf(store)

  return sources.directoryTotal(handle(), scope === undefined ? {} : { kinds: scope.kinds })
}
