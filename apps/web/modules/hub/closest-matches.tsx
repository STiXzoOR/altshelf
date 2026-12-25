'use client'

import { useTranslations } from 'next-intl'
import { useQuery } from '@tanstack/react-query'
import { GetButton } from '@/components/storefront/get-flow'
import { Lockup } from '@/components/storefront/lockup'
import { SectionHeader } from '@/components/storefront/section-header'
import type { SearchQuery } from '@/data/hub-types'
import { useStore } from '@/hooks/use-store'
import { usePathname } from '@/i18n/navigation'
import { fromApiListing } from '@/modules/hub/api-listing'
import { askSearch } from '@/modules/hub/ask-search'
import { searchKey } from '@/modules/hub/search-key'
import { labelWordsOf } from '@/modules/shell/labels'
import { appTarget } from '@/modules/storefront/get-links'

/** How many matches are offered: enough to recognise the one that was meant. */
const SHOWN = 2

/** How many are asked for: the ones that are mature are left out, and two should be left. */
const ASKED = 8

/** The fewest letters that can be a name by themselves. */
const SHORTEST_NAME = 3

/** The most that is searched for. A name is shorter, and a stranger's address can be thousands long. */
const LONGEST_NAME = 60

/** The site's own words for a part of itself, which say nothing of what was looked for. */
const OWN_WORDS = new Set(['apps', 'sources', 'news', 'versions', 'categories', 'games', 'catalogue'])

/** How an old site's pages end. */
const FILE_ENDING = /\.(?:html?|php|aspx?)$/i

function decoded(part: string): string {
  try {
    return decodeURIComponent(part)
  } catch {
    // Not escaped as an address is. It is read as it stands.
    return part
  }
}

/**
 * What an address asks for, in words: its last part that is not the site's own word, with what joins words in an address
 * as spaces. An app's address ends in its bundle id, whose last part is most often its name.
 */
export function wordsOf(pathname: string): string {
  const last = pathname.split('/').findLast((part) => part !== '' && !OWN_WORDS.has(part.toLowerCase())) ?? ''
  const words = decoded(last).replace(FILE_ENDING, '')
  const name = words.split('.').at(-1) ?? ''

  return [...(name.length < SHORTEST_NAME ? words : name).replaceAll(/[-_+]+/g, ' ').trim()]
    .slice(0, LONGEST_NAME)
    .join('')
}

interface ClosestMatchesProps {
  /** The section's title. */
  label: string
}

/**
 * The apps closest to an address nobody has that the reader's store installs, or nothing at all: a reader who mistyped is
 * not told that a search failed too.
 *
 * It asks in the browser, so that a stream of made-up addresses costs the server no search. It is drawn there alone too
 * (`not-found-page.tsx`), where the store is known from the start and is asked for once.
 */
export function ClosestMatches(props: ClosestMatchesProps) {
  const source = useTranslations('source')
  const labels = useTranslations('labels')
  const notices = useTranslations('notices')
  const [store] = useStore()
  const query: SearchQuery = {
    q: wordsOf(usePathname()),
    limit: ASKED,
    ...(store === 'all' ? {} : { store })
  }

  const matches = useQuery({
    queryKey: searchKey(query),
    // Without words the endpoint answers with the whole catalogue.
    enabled: query.q !== '',
    retry: false,
    queryFn: async ({ signal }) =>
      (await askSearch(query, signal)).results
        .map(fromApiListing)
        .filter((listing) => listing.app.sensitive !== true)
        .slice(0, SHOWN)
  })

  if (matches.data === undefined || matches.data.length === 0) {
    return null
  }

  return (
    <section data-slot='closest-matches' aria-label={props.label}>
      <SectionHeader title={props.label} level={2} />
      <ul aria-label={props.label} className='max-w-160'>
        {matches.data.map((listing) => (
          <li key={listing.app.bundleId}>
            <Lockup
              listing={listing}
              size={56}
              rule
              href={`/apps/${encodeURIComponent(listing.app.bundleId)}`}
              action={<GetButton target={appTarget(listing)} label={source('get')} />}
              labelWords={labelWordsOf(labels)}
              revealLabel={notices('reveal')}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
