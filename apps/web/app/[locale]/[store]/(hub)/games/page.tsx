import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { cn } from '@altshelf/ui/lib/utils'
import { JsonLd } from '@/components/json-ld'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { AppsFront } from '@/modules/hub/apps-front'
import { HubChrome } from '@/modules/hub/chrome'
import { breadcrumbs } from '@/modules/seo/structured-data'
import { storeOf } from '@/modules/shell/store-cookie'
import { StorePill } from '@/modules/shell/store-pill'
import { GAMES_HREF } from '@/modules/shell/tabs'
import { pageMetadata } from '@/modules/storefront/metadata'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/games'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return pageMetadata({ title: t('games'), description: t('gamesLede'), canonical: GAMES_HREF })
}

/** Games (redesign §5): the Apps page over the games alone, which Apps leaves to it. */
export default async function GamesPage(props: PageProps<'/[locale]/[store]/games'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const store = storeOf(params.store)
  const t = await getTranslations('hub')

  return (
    <HubChrome
      section='games'
      hero={
        <div className={cn('mx-auto max-w-(--measure)', PAGE_TITLE_INSET)}>
          <PageTitle title={t('games')} accessory={<StorePill known={store} />} />
        </div>
      }
    >
      <div data-slot='games-body' className='mx-auto flex max-w-(--measure) flex-col gap-6 px-(--gutter) pb-6 lg:pb-8'>
        {await AppsFront({ scope: { only: 'games' }, store })}
      </div>
      <JsonLd data={[breadcrumbs(params.locale, [{ name: t('games'), path: GAMES_HREF }])]} />
    </HubChrome>
  )
}
