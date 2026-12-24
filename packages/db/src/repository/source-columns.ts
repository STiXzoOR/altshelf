/** The columns of a source as a page reads them. A run reads the table itself, which holds only what the feed said. */
import { getTableColumns, sql } from 'drizzle-orm'
import { appsTable } from '../schema/apps.ts'
import { catalogTable } from '../schema/catalog.ts'
import { sourcesTable } from '../schema/sources.ts'
import { holds } from './scope.ts'

const isMature = sql`(${sourcesTable.feedNsfw} or ${holds(sourcesTable.flags, 'nsfw')})`

/** `catalogLabels`, for a read that has to leave a mature app out. */
const isMatureApp = sql`(case when ${catalogTable.labels} is null
  then ${holds(catalogTable.flags, 'nsfw')} else ${holds(catalogTable.labels, 'mature')} end)`

const appName = sql`lower(trim(${appsTable.name}))`
const sourceName = sql`lower(trim(${sourcesTable.name}))`
const nextLetter = sql`substr(${sourceName}, length(${appName}) + 1, 1)`

/** Whether an app's whole name begins the source's, and ends where a word does. The ranges are the letters past ASCII. */
const isNamesake = sql`(${appName} <> '' and substr(${sourceName}, 1, length(${appName})) = ${appName}
  and not (${nextLetter} glob '[a-z0-9]' or coalesce(unicode(${nextLetter}), 0) between 192 and 8191
    or coalesce(unicode(${nextLetter}), 0) between 12352 and 64255))`

/** An app's name with a space for each mark that ends a word. */
const spacedName = ['-', '!', ':', '.', ',', '(', '+', '_'].reduce(
  (name, mark) => sql`replace(${name}, ${mark}, ' ')`,
  appName
)
const firstWord = sql`substr(${spacedName}, 1, instr(${spacedName} || ' ', ' ') - 1)`

/** Whether an app's first word begins the source's name. Under three letters it says nothing. */
const isAlike = sql`(length(${firstWord}) >= 3 and substr(${sourceName}, 1, length(${firstWord})) = ${firstWord})`

const isOnlyApp = sql`(select count(*) from ${appsTable} where ${appsTable.sourceId} = ${sourcesTable.id}) = 1`

/**
 * The icon a source is shown by: its own, or else its own app's (CONTEXT.md, Source).
 *
 * Wrapped once more because Drizzle takes the table's name off the columns it finds directly in a selected expression, and
 * `apps` has a name and an icon too.
 */
const shownIcon = sql<string | null>`${sql`case
  when trim(coalesce(${sourcesTable.iconUrl}, '')) <> '' then ${sourcesTable.iconUrl}
  when ${isMature} or ${holds(sourcesTable.flags, 'tweaked')} then null
  else (
    select ${appsTable.iconUrl} from ${appsTable}
    left join ${catalogTable} on ${catalogTable.bundleId} = ${appsTable.bundleId}
    where ${appsTable.sourceId} = ${sourcesTable.id}
      and trim(coalesce(${appsTable.iconUrl}, '')) <> ''
      and not ${isMatureApp}
      and (${isNamesake} or (${isAlike} and ${isOnlyApp}))
    order by length(${appName}) desc, ${appsTable.beta}, ${appsTable.bundleId}
    limit 1
  ) end`}`

export const sourceColumns = { ...getTableColumns(sourcesTable), iconUrl: shownIcon }
