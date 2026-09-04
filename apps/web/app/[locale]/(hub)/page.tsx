import { Suspense } from 'react'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Listing } from '@altshelf/constants/catalog'
import { Skeleton } from '@altshelf/ui/components/skeleton'
import { AppRow } from '@/components/storefront/app-row'
import { CategoryChip } from '@/components/storefront/category-chip'
import { EmptyState } from '@/components/storefront/empty-state'
import { SectionHeader } from '@/components/storefront/section-header'
import { Shelf } from '@/components/storefront/shelf'
import { hub } from '@/data/hub'
import { categoryKey } from '@/modules/hub/categories'
import { HubChrome } from '@/modules/hub/chrome'

/** The canonical page for an app. The bundle id is encoded: feeds publish ids with characters a path must escape. */
const hrefFor = (listing: Listing): string => `/apps/${encodeURIComponent(listing.app.bundleId)}`

/**
 * The shelves and the category chips — everything on this page that needs the catalogue.
 *
 * Its own component inside `<Suspense>` so the page is a static shell that streams its data, which is §7.2's
 * model. Reading the catalogue above the boundary makes the whole route build-time work, and a build has no
 * database: CI found that rather than a reviewer, because a local build had one in the environment.
 */
async function Shelves() {
  const catalogue = hub()
  const [shelves, categories] = await Promise.all([catalogue.shelves(), catalogue.categories()])
  const t = await getTranslations('hub')
  const words = await getTranslations('app')
  const notices = await getTranslations('notices')

  const filled = shelves.filter((shelf) => shelf.listings.length > 0)
  const titles = { featured: t('shelfFeatured'), recent: t('shelfRecent'), popular: t('shelfPopular') } as const
  /** What a shelf is called, and what it is keyed by: a category shelf is named in the category's words. */
  const named = filled.map((shelf) =>
    shelf.kind === 'category'
      ? { key: `category-${shelf.category}`, title: words(categoryKey(shelf.category)), listings: shelf.listings }
      : { key: shelf.kind, title: titles[shelf.kind], listings: shelf.listings }
  )

  return (
    <>
      {named.length === 0 ? (
        <EmptyState title={t('emptyTitle')} body={t('emptyBody')} />
      ) : (
        named.map((shelf) => (
          <section key={shelf.key}>
            <SectionHeader title={shelf.title} href='/apps' linkLabel={t('seeAll')} level={2} />
            <Shelf label={shelf.title}>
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
    </>
  )
}

/** What the shell shows while the shelves are on their way. */
function ShelvesSkeleton() {
  return (
    <div data-slot='home-skeleton' className='flex flex-col gap-8'>
      {[0, 1].map((shelf) => (
        <div key={shelf} className='flex flex-col gap-3'>
          <Skeleton className='h-7 w-56' />
          <Skeleton className='h-44 w-full rounded-2xl' />
        </div>
      ))}
    </div>
  )
}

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
  const t = await getTranslations('hub')

  return (
    <HubChrome section='home'>
      <div className='mx-auto flex max-w-7xl flex-col gap-8 px-4 py-6 lg:px-10 lg:py-10'>
        <header>
          <h1 className='text-3xl font-bold tracking-tight lg:text-4xl'>AltShelf</h1>
          <p className='mt-1 text-muted-foreground'>{t('tagline')}</p>
        </header>

        <Suspense fallback={<ShelvesSkeleton />}>
          <Shelves />
        </Suspense>
      </div>
    </HubChrome>
  )
}
