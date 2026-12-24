'use client'

import * as React from 'react'
import { Clock01Icon, RefreshIcon, WifiOff01Icon } from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import type { AppView, Listing, SourceView } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList
} from '@altshelf/ui/components/autocomplete'
import { Icon } from '@altshelf/ui/components/icon'
import { useAsyncOptions } from '@altshelf/ui/hooks/use-async-options'
import { AppIcon } from '@/components/storefront/app-icon'
import { IntentLink } from '@/components/storefront/intent-link'
import { LabelBadges } from '@/components/storefront/lockup'
import { SourceIcon } from '@/components/storefront/source-icon'
import { useOnline } from '@/hooks/use-online'
import { useRecentSearches } from '@/hooks/use-recent-searches'
import { useStore } from '@/hooks/use-store'
import { fromApiListing, fromApiSource } from '@/modules/hub/api-listing'
import { askSearch } from '@/modules/hub/ask-search'
import { resultHref } from '@/modules/hub/result-href'

/** Long enough that a word typed at a normal speed is one request, and short enough to feel like an answer. */
const DEBOUNCE_MS = 250

/** The one suggestion that is no link: it asks again. */
const RETRY = 'retry'

const RECENT_WHILE_TYPING = 3
const CATEGORIES = 3
const APPS = 5
const SOURCES = 3

export interface SuggestionWords {
  /** What the list is, for a screen reader. */
  label: string
  recent: string
  category: string
  topHits: string
  sources: string
  /** Over the apps in place of `topHits`, when their names are only near what was typed. */
  closest: string
  nothing: (query: string) => string
  /** Where a request was not answered, which says nothing about the words. */
  unreachable: string
  offline: string
  retry: string
  /** What each label of an app is called, as in a result's row. */
  labels: Readonly<Record<Label, string>>
  /** Read out when the typing pauses. */
  count: (count: number) => string
}

export interface Suggestions {
  words: SuggestionWords
  categories: readonly { href: string; label: string; icon: IconSvgElement }[]
}

type Hit = { kind: 'app'; app: AppView; isNear: boolean } | { kind: 'source'; source: SourceView }

interface SearchSuggestionsProps {
  suggestions: Suggestions
  /** What is in the field this one stands in for, at the moment it does. */
  defaultValue: string
  /** The field as the form drew it, for the one here to be drawn as. */
  field: React.ReactElement
  /** That field, still in the form. This one takes the focus and the caret from it. */
  standsInFor: React.RefObject<HTMLInputElement | null>
  onTaken: () => void
}

/** A mature app has its initial and no picture. The control that lifts a blur is a button, and an option can hold none. */
const picturable = (listing: Listing): AppView => {
  const { iconUrl: _iconUrl, iconBlur: _iconBlur, sensitive, ...app } = listing.app
  return sensitive === true ? app : listing.app
}

/** The first of each name: two rows alike are no choice. The results have them all, with what tells them apart. */
const onePerName = (sources: readonly SourceView[]): readonly SourceView[] => {
  const names = sources.map((source) => source.name.toLowerCase())
  return sources.filter((_source, index) => names.indexOf(names[index] ?? '') === index)
}

const isIn = (text: string, words: string): boolean => text.toLowerCase().includes(words.toLowerCase())

interface SuggestionProps {
  /** Of its own among all of them. */
  id: string
  href: string
  name: string
  detail?: string | undefined
  /** Said with the name. Beside the name, or under it where the name leaves no room. */
  labels?: React.ReactNode
  picture: React.ReactNode
}

function Suggestion(props: SuggestionProps) {
  return (
    <AutocompleteItem value={props.id} label={props.name} render={<IntentLink href={props.href} />}>
      <span className='flex size-8.5 shrink-0 items-center justify-center'>{props.picture}</span>
      <span className='min-w-0 flex-1'>
        <span className='flex flex-wrap items-center gap-x-1.5'>
          <span data-slot='suggestion-name' className='max-w-full truncate font-semibold'>
            {props.name}
          </span>{' '}
          {props.labels}
        </span>{' '}
        {props.detail === undefined ? null : (
          <span className='block truncate text-xs text-foreground/75'>{props.detail}</span>
        )}
      </span>
    </AutocompleteItem>
  )
}

interface GroupProps {
  label: string
  children: readonly React.ReactNode[]
}

function Group(props: GroupProps) {
  return props.children.length === 0 ? null : (
    <AutocompleteGroup>
      <AutocompleteGroupLabel>{props.label}</AutocompleteGroupLabel>
      {props.children}
    </AutocompleteGroup>
  )
}

const glyph = (icon: IconSvgElement) => <Icon icon={icon} size={20} strokeWidth={2} className='text-foreground/75' />

/**
 * The search field with suggestions under it: the reader's own searches, the categories and the names that match.
 *
 * It takes the place of a plain field once the reader uses it (`search-field.tsx` loads it), so everything here weighs on
 * nobody who does not search. The words stay the field's value and the form stays the form: Enter sends them, and a
 * suggestion is a link that leaves them as they were.
 */
export function SearchSuggestions(props: SearchSuggestionsProps) {
  const words = props.suggestions.words
  const [query, setQuery] = React.useState(props.defaultValue)
  const [isAsked, setAsked] = React.useState(false)
  const [group, setGroup] = React.useState<Element | null>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)
  /** Set as Try again is chosen, which would otherwise close the pane it is in. */
  const isRetrying = React.useRef(false)
  const [store] = useStore()
  const isOnline = useOnline()
  const searches = useRecentSearches()

  const hits = useAsyncOptions<Hit>(
    async (typed, request) => {
      const body = await askSearch(
        { q: typed.trim(), limit: APPS, ...(store === 'all' ? {} : { store }) },
        request.signal
      )
      return [
        ...body.results
          .slice(0, APPS)
          .map((result): Hit => ({ kind: 'app', app: picturable(fromApiListing(result)), isNear: body.loose })),
        ...onePerName(body.sources.map(fromApiSource))
          .slice(0, SOURCES)
          .map((source): Hit => ({ kind: 'source', source }))
      ]
    },
    { debounce: DEBOUNCE_MS, minLength: 1, query: props.defaultValue, immediate: props.defaultValue.trim() !== '' }
  )

  const takeOver = React.useEffectEvent(() => {
    const before = props.standsInFor.current
    const input = inputRef.current
    if (before !== null && input !== null && document.activeElement === before) {
      const caret = [before.selectionStart, before.selectionEnd] as const
      input.focus({ preventScroll: true })
      input.setSelectionRange(...caret)
    }
    setGroup(input?.closest('[data-slot="input-group"]') ?? null)
    props.onTaken()
  })

  // Before the paint, so the reader sees one field throughout. The focus goes from one to the other and never to the page,
  // which would put an iPhone's keyboard away.
  React.useLayoutEffect(() => takeOver(), [])

  const typed = query.trim()
  const recent =
    typed === ''
      ? searches.recent
      : searches.recent
          .filter((search) => isIn(search, typed) && search.toLowerCase() !== typed.toLowerCase())
          .slice(0, RECENT_WHILE_TYPING)
  const categories =
    typed === ''
      ? []
      : props.suggestions.categories.filter((category) => isIn(category.label, typed)).slice(0, CATEGORIES)
  const hasFailed = typed !== '' && hits.status === 'error'
  // The last answer stays while the next is on its way. After a failure it is an answer to other words.
  const found = typed === '' || hasFailed ? [] : hits.items
  const apps = found.filter((hit) => hit.kind === 'app')
  const sources = found.filter((hit) => hit.kind === 'source')
  const count = recent.length + categories.length + apps.length + sources.length
  // Only of words that were asked about: a word still being composed is in the field and in no request.
  const isNothing = count === 0 && typed !== '' && hits.status === 'idle' && hits.query.trim() === typed
  const failure = isOnline ? words.unreachable : words.offline

  return (
    <Autocomplete
      name='q'
      defaultValue={props.defaultValue}
      filter={false}
      status={hits.status}
      openOnFocus
      // Open when it is asked for and there is something in it: never an empty pane while the first answer is on its way.
      open={isAsked && (count > 0 || isNothing || hasFailed)}
      onOpenChange={(open) => {
        setAsked(open || isRetrying.current)
        isRetrying.current = false
      }}
      announcement={(change) =>
        change.type === 'removed' || change.loading
          ? null
          : hasFailed
            ? failure
            : change.count === 0
              ? null
              : words.count(change.count)
      }
      onValueChange={(value, details) => {
        if (details.item !== undefined) {
          // A suggestion is a link, and not words for the field.
          details.cancel()
          if (details.item.value === RETRY) {
            isRetrying.current = true
            hits.reload()
          }
          return
        }
        setQuery(value)
        hits.setQuery(value, details)
      }}
    >
      <AutocompleteInput ref={inputRef} render={props.field} data-slot='input-group-control' />
      <AutocompleteContent
        anchor={group}
        sideOffset={8}
        className='w-[max(var(--anchor-width),min(21rem,calc(100vw-3rem)))]'
      >
        {isNothing ? <AutocompleteEmpty>{words.nothing(typed)}</AutocompleteEmpty> : null}
        <AutocompleteList aria-label={words.label}>
          <Group label={words.recent}>
            {recent.map((search) => (
              <Suggestion
                key={search}
                id={`recent:${search}`}
                href={resultHref(search)}
                name={search}
                picture={glyph(Clock01Icon)}
              />
            ))}
          </Group>
          <Group label={words.category}>
            {categories.map((category) => (
              <Suggestion
                key={category.href}
                id={`category:${category.href}`}
                href={category.href}
                name={category.label}
                picture={glyph(category.icon)}
              />
            ))}
          </Group>
          <Group label={apps.some((hit) => hit.isNear) ? words.closest : words.topHits}>
            {apps.map((hit) => (
              <Suggestion
                key={hit.app.bundleId}
                id={`app:${hit.app.bundleId}`}
                href={`/apps/${encodeURIComponent(hit.app.bundleId)}`}
                name={hit.app.name}
                detail={hit.app.subtitle ?? hit.app.developer}
                labels={<LabelBadges labels={hit.app.labels} labelWords={words.labels} className='mt-0' />}
                picture={<AppIcon app={hit.app} size='card' className='size-full' />}
              />
            ))}
          </Group>
          <Group label={words.sources}>
            {sources.map((hit) => (
              <Suggestion
                key={hit.source.slug}
                id={`source:${hit.source.slug}`}
                href={`/sources/${hit.source.slug}`}
                name={hit.source.name}
                picture={<SourceIcon source={hit.source} />}
              />
            ))}
          </Group>
          {hasFailed ? (
            <AutocompleteGroup>
              <AutocompleteGroupLabel>{failure}</AutocompleteGroupLabel>
              <AutocompleteItem value={RETRY} label={words.retry}>
                <span className='flex size-8.5 shrink-0 items-center justify-center'>
                  {glyph(isOnline ? RefreshIcon : WifiOff01Icon)}
                </span>
                <span className='font-semibold'>{words.retry}</span>
              </AutocompleteItem>
            </AutocompleteGroup>
          ) : null}
        </AutocompleteList>
      </AutocompleteContent>
    </Autocomplete>
  )
}
