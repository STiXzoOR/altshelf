import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Listing } from '@altshelf/constants/catalog'
import { AppRow } from '@/components/storefront/app-row'
import { CategoryChip } from '@/components/storefront/category-chip'
import { EmptyState } from '@/components/storefront/empty-state'
import { SectionHeader } from '@/components/storefront/section-header'
import { Shelf } from '@/components/storefront/shelf'
import { hub } from '@/data/hub'
import { categoryKey } from '@/modules/hub/categories'
import { HubChrome } from '@/modules/hub/chrome'

/**
 * The front page of the hub.
 *
 * Every app on it links to its canonical page rather than to a source's listing of it: one app is one page whoever
 * carries it, and linking into a source here would make the shelf an advertisement for whichever source happened
 * to be canonical.
 */
export default async function Home(props: PageProps<'/[locale]'>) {
  const params = await props.params
  // Without this the first `getTranslations` opts the page out of static rendering, and the shell §7.2 depends on
  // stops being static. Every page under `[locale]` calls it; a layout's call does not cover a page, because Next
  // renders the two in parallel.
  setRequestLocale(params.locale)

  const catalogue = hub()
  const [shelves, categories] = await Promise.all([catalogue.shelves(), catalogue.categories()])
  const t = await getTranslations('hub')
  const words = await getTranslations('app')
  const notices = await getTranslations('notices')

  const filled = shelves.filter((shelf) => shelf.listings.length > 0)
  const titles = { recent: t('shelfRecent'), popular: t('shelfPopular') } as const

  return (
    <HubChrome section='home'>
      <div className='mx-auto flex max-w-7xl flex-col gap-8 px-4 py-6 lg:px-10 lg:py-10'>
        <header>
          <h1 className='text-3xl font-bold tracking-tight lg:text-4xl'>AltShelf</h1>
          <p className='mt-1 text-muted-foreground'>{t('tagline')}</p>
        </header>

        {filled.length === 0 ? (
          <EmptyState title={t('emptyTitle')} body={t('emptyBody')} />
        ) : (
          filled.map((shelf) => (
            <section key={shelf.id}>
              <SectionHeader title={titles[shelf.id]} href='/apps' linkLabel={t('seeAll')} level={2} />
              <Shelf label={titles[shelf.id]}>
                {shelf.listings.map((listing) => (
                  <div key={listing.app.bundleId} className='w-44 shrink-0 lg:w-72'>
                    <AppRow
                      listing={listing}
                      label={t('seeAll')}
                      href={hrefFor(listing)}
                      revealLabel={notices('reveal')}
                    />
                  </div>
                ))}
              </Shelf>
            </section>
          ))
        )}

        {categories.length === 0 ? null : (
          <section>
            <SectionHeader title={t('browseCategories')} level={2} />
            <div className='flex flex-wrap gap-2'>
              {categories.map((category) => (
                <CategoryChip
                  key={category.id}
                  label={words(categoryKey(category.id))}
                  href={`/apps?category=${category.id}`}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </HubChrome>
  )
}

/** The canonical page for an app. The bundle id is encoded: feeds publish ids with characters a path must escape. */
const hrefFor = (listing: Listing): string => `/apps/${encodeURIComponent(listing.app.bundleId)}`
