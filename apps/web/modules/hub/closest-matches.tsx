'use client'

import { useTranslations } from 'next-intl'
import { useQuery } from '@tanstack/react-query'
import { GetButton } from '@/components/storefront/get-flow'
import { Lockup } from '@/components/storefront/lockup'
import { SectionHeader } from '@/components/storefront/section-header'
import type { SearchQuery } from '@/data/hub-types'
import { usePathname } from '@/i18n/navigation'
import type { SearchResponse } from '@/lib/api/search-schema'
import { fromApiListing } from '@/modules/hub/api-listing'
import { searchKey, searchPath } from '@/modules/hub/search-key'
import { labelWordsOf } from '@/modules/shell/labels'
import { appTarget } from '@/modules/storefront/get-links'

/** How many matches are offered: enough to recognise the one that was meant. */
const SHOWN = 2

/** The fewest letters that can be a name by themselves. */
const SHORTEST_NAME = 3

/**
 * What an address asks for, in words: its last part, with what joins words in an address as spaces. An app's address
 * ends in its bundle id, whose last part is most often its name.
 */
export function wordsOf(pathname: string): string {
  const last = pathname.split('/').findLast((part) => part !== '') ?? ''
  let words = last
  try {
    words = decodeURIComponent(last)
  } catch {
    // Not escaped as an address is. It is read as it stands.
  }
  const name = words.split('.').at(-1) ?? ''

  return (name.length < SHORTEST_NAME ? words : name).replaceAll(/[-_+]+/g, ' ').trim()
}

interface ClosestMatchesProps {
  /** The section's title. */
  label: string
}

/**
 * The apps closest to an address nobody has, or nothing at all: a reader who mistyped is not told that a search failed
 * too. It asks in the browser, because one page answers every unknown address.
 */
export function ClosestMatches(props: ClosestMatchesProps) {
  const source = useTranslations('source')
  const labels = useTranslations('labels')
  const notices = useTranslations('notices')
  const query: SearchQuery = { q: wordsOf(usePathname()), limit: SHOWN }

  const matches = useQuery({
    queryKey: searchKey(query),
    // Without words the endpoint answers with the whole catalogue.
    enabled: query.q !== '',
    retry: false,
    queryFn: async () => {
      const response = await fetch(searchPath(query))
      if (!response.ok) {
        throw new Error(`search failed with ${response.status}`)
      }
      // Typed rather than parsed, as in `browse.tsx`: the handler has checked its own answer.
      const body: SearchResponse = await response.json()
      return body.results.map(fromApiListing)
    }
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
