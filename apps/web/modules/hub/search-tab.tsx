import { getTranslations } from 'next-intl/server'
import { InternetAntenna02Icon, Search01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@altshelf/ui/components/icon'
import { IntentLink } from '@/components/storefront/intent-link'
import { LinkCard } from '@/components/storefront/link-card'
import { SectionHeader } from '@/components/storefront/section-header'
import { hub } from '@/data/hub'
import { listedCategories, withGames } from '@/modules/hub/categories'
import { CategoryTiles } from '@/modules/hub/category-tiles'
import { discoverOf } from '@/modules/hub/discover'
import { RecentSearches } from '@/modules/hub/recent-searches'
import { resultHref } from '@/modules/hub/result-href'
import type { StoreFilter } from '@/modules/shell/preferences'

interface SearchTabProps {
  /** The reader's store, from the page's path (ADR 0048). */
  store: StoreFilter
}

/**
 * The Search tab before a search (redesign §7.3): the reader's last searches, a few worth trying, and the catalogue by
 * category and by source. The results have the address of their own they always had.
 */
export async function SearchTab(props: SearchTabProps) {
  const catalogue = hub()
  const [words, counts, shelves, directory] = await Promise.all([
    discoverOf(props.store),
    catalogue.categories(props.store),
    catalogue.shelves(props.store),
    catalogue.directory({ page: 1 }, props.store)
  ])
  const t = await getTranslations('hub')
  const categories = withGames(counts, listedCategories(counts))

  return (
    <div data-slot='search-tab' className='flex flex-col gap-8'>
      <RecentSearches
        heading={<SectionHeader title={t('recent')} level={2} />}
        label={t('recent')}
        clearLabel={t('clearRecent')}
      />

      {words.length === 0 ? null : (
        <section aria-label={t('discover')}>
          <SectionHeader title={t('discover')} level={2} className='mb-1' />
          <ul className='grid md:grid-cols-2 md:gap-x-7'>
            {words.map((word) => (
              <li key={word} className='border-b-[0.5px] border-border'>
                <IntentLink
                  href={resultHref(word)}
                  className='flex h-12 items-center gap-3 rounded-xs text-title-3 text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/30'
                >
                  <Icon icon={Search01Icon} size={18} strokeWidth={2.2} />
                  <span lang='en'>{word}</span>
                </IntentLink>
              </li>
            ))}
          </ul>
        </section>
      )}

      {categories.length === 0 ? null : (
        <section aria-label={t('browseCategories')}>
          <SectionHeader title={t('browseCategories')} level={2} />
          {await CategoryTiles({ categories, shelves })}
        </section>
      )}

      <LinkCard
        href='/sources'
        icon={InternetAntenna02Icon}
        title={t('browseSources')}
        text={t('browseSourcesBody', { count: directory.total })}
      />
    </div>
  )
}
