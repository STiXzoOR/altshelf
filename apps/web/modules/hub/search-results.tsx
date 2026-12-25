'use client'

import type * as React from 'react'
import { Search01Icon } from '@hugeicons/core-free-icons'
import { parseAsStringLiteral, useQueryState } from 'nuqs'
import type { Listing, SourceView } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { Button, buttonVariants } from '@altshelf/ui/components/button'
import { cn } from '@altshelf/ui/lib/utils'
import { EmptyState } from '@/components/storefront/empty-state'
import { GetButton } from '@/components/storefront/get-flow'
import { IntentLink } from '@/components/storefront/intent-link'
import { SearchCard } from '@/components/storefront/search-card'
import { SectionHeader } from '@/components/storefront/section-header'
import { Segmented } from '@/components/storefront/segmented'
import { SourceRow } from '@/components/storefront/source-row'
import type { TrustLabels } from '@/components/storefront/trust-badge'

/** One kind of result alone, or both, which the address leaves out. */
const KIND = parseAsStringLiteral(['all', 'apps', 'sources']).withDefault('all')

/** What a search for words has beside its apps. A list by category or by date has none of it. */
interface SearchParts {
  sources: readonly { source: SourceView; appCountLabel: string }[]
  /** Whether more match than are here: one or two letters find hundreds, and the answer has a hundred. */
  hasMoreSources: boolean
  /** The nearest names, for when nothing holds the words. */
  closest: readonly Listing[]
  trustLabels: TrustLabels
  words: {
    show: string
    all: string
    apps: string
    sources: string
    /** The two kinds with their counts, on the control. */
    showApps: string
    showSources: string
    closest: string
    submit: string
    add: string
    everySource: string
  }
}

interface MoreParts {
  label: string
  pending: boolean
  /** Why the rest did not come, when it did not. */
  failure?: string | undefined
  onMore: () => void
}

interface SearchResultsProps {
  results: readonly Listing[]
  /** For a screen reader alone: the App Store shows no count over its results, and neither does this. */
  countLabel: string
  getLabel: string
  emptyTitle: string
  emptyBody: string
  /** What each label is called, for every card. */
  labelWords: Readonly<Record<Label, string>>
  revealLabel: string
  pending?: boolean
  /** The way to the rest, when the first page was not the whole answer. */
  more?: MoreParts
  search?: SearchParts
  className?: string | undefined
}

type CardWords = Pick<SearchResultsProps, 'getLabel' | 'labelWords' | 'revealLabel'>

interface CardGridProps extends CardWords {
  listings: readonly Listing[]
  pending?: boolean | undefined
}

function CardGrid(props: CardGridProps) {
  return (
    <ul
      data-slot='search-results-list'
      data-pending={props.pending === true ? 'true' : undefined}
      className={cn(
        'grid grid-cols-1 gap-y-6 transition-opacity lg:grid-cols-3 lg:gap-x-5',
        props.pending === true && 'opacity-60'
      )}
    >
      {props.listings.map((listing) => (
        // `min-w-0`: the grid's column sizes to its item's minimum, and a card's minimum is its longest unbroken
        // line — without it the cards run past a phone's edge and the Gets with them.
        <li key={listing.app.bundleId} className='min-w-0'>
          <SearchCard
            listing={listing}
            label={props.getLabel}
            href={`/apps/${encodeURIComponent(listing.app.bundleId)}`}
            labelWords={props.labelWords}
            revealLabel={props.revealLabel}
          />
        </li>
      ))}
    </ul>
  )
}

interface NothingProps extends CardWords {
  title: string
  body: string
  search?: SearchParts | undefined
  pending: boolean | undefined
}

/** Nothing holds the words. What is closest, and the way to tell us of a source that has it. */
function Nothing(props: NothingProps) {
  const search = props.search
  if (search === undefined) {
    return <EmptyState title={props.title} body={props.body} />
  }

  return (
    <div
      data-slot='search-results-nothing'
      className={cn('flex flex-col gap-6 transition-opacity', props.pending === true && 'opacity-60')}
    >
      <EmptyState title={props.title} body={props.body} icon={Search01Icon} className='pb-2' />
      {search.closest.length === 0 ? null : (
        <section aria-label={search.words.closest}>
          <SectionHeader title={search.words.closest} level={2} />
          <CardGrid
            listings={search.closest}
            getLabel={props.getLabel}
            labelWords={props.labelWords}
            revealLabel={props.revealLabel}
          />
        </section>
      )}
      <IntentLink
        href='/sources?submit=true'
        className={cn(buttonVariants({ variant: 'pill', size: 'pill' }), 'self-center')}
      >
        {search.words.submit}
      </IntentLink>
    </div>
  )
}

interface KindSectionProps {
  /** Its heading, where there is more than one kind on the page. */
  title: string | undefined
  children: React.ReactNode
}

function KindSection(props: KindSectionProps) {
  return props.title === undefined ? (
    props.children
  ) : (
    <section aria-label={props.title}>
      <SectionHeader title={props.title} level={2} />
      {props.children}
    </section>
  )
}

/**
 * The results as `apps.apple.com`'s search page (spec §20.8): a grid of search cards, one column below lg and three
 * from it at its 24 × 20, 16 under the title box from lg and 8 below it, and a pill for the rest under the grid.
 *
 * A search for words finds sources as well, as rows under the apps. Where there are both, a control over them counts each
 * and can show one kind alone.
 */
export function SearchResults(props: SearchResultsProps) {
  // In the address, so that the way back from a result finds it as it was.
  const [chosen, setChosen] = useQueryState('show', KIND)
  const search = props.search
  const sources = search?.sources ?? []
  const hasBoth = props.results.length > 0 && sources.length > 0
  // The next search may find one kind only, and what was chosen for this one would then hide it.
  const kind = hasBoth ? chosen : 'all'
  const cards = { getLabel: props.getLabel, labelWords: props.labelWords, revealLabel: props.revealLabel }

  return (
    <div data-slot='search-results' className={cn('flex flex-col gap-6 pt-2 lg:pt-4', props.className)}>
      <p role='status' aria-live='polite' className='sr-only'>
        {props.countLabel}
      </p>

      {search === undefined || !hasBoth ? null : (
        <div className='md:self-start'>
          <Segmented
            label={search.words.show}
            value={kind}
            onValueChange={(next) => void setChosen(next)}
            options={[
              { value: 'all', label: search.words.all },
              { value: 'apps', label: search.words.showApps },
              { value: 'sources', label: search.words.showSources }
            ]}
          />
        </div>
      )}

      {props.results.length > 0 || sources.length > 0 ? null : (
        <Nothing title={props.emptyTitle} body={props.emptyBody} search={search} pending={props.pending} {...cards} />
      )}

      {props.results.length === 0 || kind === 'sources' ? null : (
        <KindSection title={hasBoth ? search?.words.apps : undefined}>
          <CardGrid listings={props.results} pending={props.pending} {...cards} />
        </KindSection>
      )}

      {props.more === undefined || kind === 'sources' ? null : (
        <div data-slot='search-results-more' className='flex flex-col items-center gap-2'>
          {/* Always there, so that a reader is told when it has something to say. */}
          <p aria-live='polite' className='text-callout text-muted-foreground empty:hidden'>
            {props.more.failure}
          </p>
          <Button
            variant='pill'
            size='pill'
            // Not `disabled`, which would put the focus on the page.
            aria-busy={props.more.pending}
            aria-disabled={props.more.pending}
            className='aria-busy:opacity-60'
            {...(props.more.pending ? {} : { onClick: props.more.onMore })}
          >
            {props.more.label}
          </Button>
        </div>
      )}

      {search === undefined || sources.length === 0 || kind === 'apps' ? null : (
        <KindSection title={search.words.sources}>
          <ul data-slot='search-results-sources' className='grid lg:grid-cols-3 lg:gap-x-5'>
            {sources.map((entry) => (
              <li key={entry.source.slug} className='min-w-0'>
                <SourceRow
                  source={entry.source}
                  href={`/sources/${entry.source.slug}`}
                  appCountLabel={entry.appCountLabel}
                  trustLabels={search.trustLabels}
                  labelWords={props.labelWords}
                  action={
                    <GetButton
                      target={{ kind: 'source', slug: entry.source.slug, name: entry.source.name }}
                      label={search.words.add}
                    />
                  }
                  rule
                />
              </li>
            ))}
          </ul>
          {search.hasMoreSources ? (
            <div className='mt-6 flex justify-center'>
              <IntentLink href='/sources' className={buttonVariants({ variant: 'pill', size: 'pill' })}>
                {search.words.everySource}
              </IntentLink>
            </div>
          ) : null}
        </KindSection>
      )}
    </div>
  )
}
