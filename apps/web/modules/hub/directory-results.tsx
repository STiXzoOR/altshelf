import { getLocale, getTranslations } from 'next-intl/server'
import { ArrowRight01Icon, InternetAntenna02Icon, PlusSignCircleIcon } from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import { createLoader, createSearchParamsCache } from 'nuqs/server'
import type { SourceView } from '@altshelf/constants/catalog'
import { Icon } from '@altshelf/ui/components/icon'
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@altshelf/ui/components/item'
import { JsonLd } from '@/components/json-ld'
import { EmptyState } from '@/components/storefront/empty-state'
import { GetButton } from '@/components/storefront/get-flow'
import { IntentLink } from '@/components/storefront/intent-link'
import { Pagination } from '@/components/storefront/pagination'
import { SectionHeader } from '@/components/storefront/section-header'
import { SourceRow } from '@/components/storefront/source-row'
import { hub } from '@/data/hub'
import { DIRECTORY_PAGE_SIZE, type HealthReport } from '@/data/hub-types'
import { DirectoryFilter } from '@/modules/hub/directory-filter'
import { directoryParsers, type DirectoryState } from '@/modules/hub/directory-params'
import { collection } from '@/modules/seo/structured-data'
import { labelWordsOf } from '@/modules/shell/labels'
import type { StoreFilter } from '@/modules/shell/preferences'
import { healthLabelsOf, trustLabelsOf } from '@/modules/storefront/trust-words'

const params = createSearchParamsCache(directoryParsers)
/** The same, for the metadata, which is not in the request's cache. */
const readDirectory = createLoader(directoryParsers)

export interface DirectoryResultsProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
  /** The reader's store, from the page's path (ADR 0048). */
  store: StoreFilter
  /** How many sources there are for that store, whatever has been narrowed since. */
  total: number
  health: HealthReport
}

/** The directory as it opens, with nothing narrowed. */
const EVERY_SOURCE: DirectoryState = { trust: 'all', q: '', page: 1 }

/** The address of one page of the directory, with nothing at its default in it. */
function directoryHref(state: DirectoryState, page: number): string {
  const query = new URLSearchParams()
  if (state.trust !== 'all') {
    query.set('trust', state.trust)
  }
  if (state.q !== '') {
    query.set('q', state.q)
  }
  if (page > 1) {
    query.set('page', String(page))
  }
  const search = query.toString()

  return search === '' ? '/sources' : `/sources?${search}`
}

interface LinkCardProps {
  href: string
  icon: IconSvgElement
  title: string
  text: string
}

/** A card that leads somewhere else, at the end of the list. */
function LinkCard(props: LinkCardProps) {
  return (
    <Item
      data-slot='link-card'
      render={<IntentLink href={props.href} />}
      className='flex-nowrap rounded-3xl border-0 bg-card px-4 py-3.5 shadow-sm [a]:hover:bg-muted'
    >
      <ItemMedia variant='icon' className='text-primary'>
        <Icon icon={props.icon} size={24} strokeWidth={1.75} className='size-6' />
      </ItemMedia>
      <ItemContent className='gap-0'>
        <ItemTitle className='text-title-3 font-semibold'>{props.title}</ItemTitle>
        <ItemDescription className='text-callout'>{props.text}</ItemDescription>
      </ItemContent>
      <Icon icon={ArrowRight01Icon} size={16} strokeWidth={2.5} className='text-muted-foreground' />
    </Item>
  )
}

interface DirectoryPlace {
  page: number
  path: string
}

/**
 * The page of the whole directory an address is, for a search engine: each has other sources. A filtered page has some of
 * the same again, and one past the end has none, so those are the first.
 */
export async function directoryPlace(searchParams: DirectoryResultsProps['searchParams']): Promise<DirectoryPlace> {
  const state = readDirectory(await searchParams)
  const isAPage =
    state.trust === 'all' &&
    state.q.trim() === '' &&
    state.page > 1 &&
    (await hub().directory({ page: state.page }, 'all')).sources.length > 0
  const page = isAPage ? state.page : 1

  return { page, path: directoryHref(EVERY_SOURCE, page) }
}

/**
 * The directory: what narrows it, then every source with its Add, the official ones in a group of their own.
 *
 * A filter or a search has no groups: it is one list already. A phone has rows and an iPad and a desktop cards, which are
 * the same elements.
 *
 * Its own component because the address is what it answers to, awaited by the page rather than streamed behind a
 * boundary: the catalogue is a local file, so there is nothing slow enough to stream around. A blocked source never
 * reaches it, because the seam it reads through filters them.
 */
export async function DirectoryResults(props: DirectoryResultsProps) {
  const state = params.parse(await props.searchParams)
  const page = Math.max(1, state.page)
  const q = state.q.trim()
  const isNarrowed = state.trust !== 'all' || q !== ''

  const directory = await hub().directory(
    isNarrowed
      ? { ...(state.trust === 'all' ? {} : { trust: state.trust }), ...(q === '' ? {} : { query: q }), page }
      : { page, isTiered: true },
    props.store
  )

  const locale = await getLocale()
  const t = await getTranslations('hub')
  const words = await getTranslations('source')
  const get = await getTranslations('get')
  const status = await getTranslations('status')
  const trustLabels = trustLabelsOf(words)
  const healthLabels = healthLabelsOf(words)
  const labelWords = labelWordsOf(await getTranslations('labels'))
  const count = t('sourcesCount', { count: directory.total })

  const list = (sources: readonly SourceView[], label: string) => (
    <ItemGroup
      data-slot='directory-list'
      aria-label={label}
      className='grid gap-5 sm:grid-cols-2 xl:grid-cols-3 phone:grid-cols-1 phone:gap-0'
    >
      {sources.map((source, index) => (
        <div key={source.slug} role='listitem' className='grid min-w-0'>
          <SourceRow
            source={source}
            href={`/sources/${source.slug}`}
            appCountLabel={words('appCount', { count: source.appCount })}
            trustLabels={trustLabels}
            healthLabels={healthLabels}
            labelWords={labelWords}
            isCard
            rule={index < sources.length - 1}
            action={<GetButton target={{ kind: 'source', slug: source.slug, name: source.name }} label={get('add')} />}
          />
        </div>
      ))}
    </ItemGroup>
  )

  const groups = [
    { title: words('trustOfficial'), sources: directory.sources.filter((source) => source.trust === 'official') },
    { title: t('sourcesMore'), sources: directory.sources.filter((source) => source.trust !== 'official') }
  ].filter((group) => group.sources.length > 0)

  return (
    <>
      <DirectoryFilter count={props.total} />

      {/* Always there, so that a reader is told when what it says changes. */}
      <p
        role='status'
        data-slot='directory-count'
        className='-mt-2 text-callout text-muted-foreground tabular-nums empty:hidden'
      >
        {isNarrowed ? count : null}
      </p>

      {directory.sources.length > 0 ? (
        isNarrowed ? (
          list(directory.sources, count)
        ) : (
          groups.map((group) => (
            <section key={group.title} aria-label={group.title}>
              <SectionHeader title={group.title} level={2} />
              {list(group.sources, group.title)}
            </section>
          ))
        )
      ) : q !== '' && directory.total === 0 ? (
        <EmptyState
          title={t('sourcesNotFoundTitle')}
          body={t('sourcesNotFoundBody')}
          actionHref='/sources?submit=true'
          actionLabel={t('submitLink')}
        />
      ) : isNarrowed || directory.total > 0 ? (
        <EmptyState
          title={t('sourcesNoneTitle')}
          body={t('sourcesNoneBody')}
          actionHref='/sources'
          actionLabel={t('sourcesEvery')}
        />
      ) : (
        <EmptyState title={t('sourcesEmptyTitle')} body={t('sourcesEmptyBody')} />
      )}

      <Pagination
        label={t('pages')}
        page={page}
        total={Math.max(1, Math.ceil(directory.total / DIRECTORY_PAGE_SIZE))}
        hrefFor={(target) => directoryHref({ ...state, q }, target)}
        previousLabel={t('previous')}
        nextLabel={t('next')}
        countLabel={t('pageOf', { page, total: Math.max(1, Math.ceil(directory.total / DIRECTORY_PAGE_SIZE)) })}
      />

      <div data-slot='directory-more' className='grid gap-3 sm:grid-cols-2'>
        <LinkCard
          href='/sources?submit=true'
          icon={PlusSignCircleIcon}
          title={t('submitCardTitle')}
          text={t('submitCardBody')}
        />
        <LinkCard
          href='/status'
          icon={InternetAntenna02Icon}
          title={status('title')}
          text={status('counts', { working: props.health.working, failing: props.health.failing.length })}
        />
      </div>

      <p className='text-callout text-muted-foreground'>{words('footerNote')}</p>

      <JsonLd
        data={[
          collection(locale, {
            path: directoryHref(EVERY_SOURCE, isNarrowed ? 1 : page),
            name: t('sourcesTitle'),
            description: t('sourcesLede'),
            items: directory.sources.map((source) => ({ name: source.name, path: `/sources/${source.slug}` }))
          })
        ]}
      />
    </>
  )
}
