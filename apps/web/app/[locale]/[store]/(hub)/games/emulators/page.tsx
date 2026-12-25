import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { cn } from '@altshelf/ui/lib/utils'
import { JsonLd } from '@/components/json-ld'
import { EmptyState } from '@/components/storefront/empty-state'
import { LockupList } from '@/components/storefront/lockup-list'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { hub } from '@/data/hub'
import { EMULATORS_LIMIT } from '@/data/hub-types'
import { HubChrome } from '@/modules/hub/chrome'
import { breadcrumbs, collection } from '@/modules/seo/structured-data'
import { appLinks } from '@/modules/seo/trails'
import { labelWordsOf } from '@/modules/shell/labels'
import { storeOf } from '@/modules/shell/store-cookie'
import { StorePill } from '@/modules/shell/store-pill'
import { EMULATORS_HREF, GAMES_HREF } from '@/modules/shell/tabs'
import { pageMetadata } from '@/modules/storefront/metadata'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/games/emulators'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return pageMetadata({ title: t('emulators'), description: t('emulatorsLede'), canonical: EMULATORS_HREF })
}

/** Every emulator, behind the shelf in Games (CONTEXT.md — Emulator): a title, a way back and one plain list. */
export default async function EmulatorsPage(props: PageProps<'/[locale]/[store]/games/emulators'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const store = storeOf(params.store)
  const emulators = await hub().emulators(store, EMULATORS_LIMIT)
  const t = await getTranslations('hub')
  const words = await getTranslations('app')
  const source = await getTranslations('source')
  const labels = await getTranslations('labels')
  const notices = await getTranslations('notices')

  return (
    <HubChrome
      section='games'
      hero={
        <div className={cn('mx-auto max-w-(--measure)', PAGE_TITLE_INSET)}>
          <PageTitle
            title={t('emulators')}
            back={{ href: GAMES_HREF, label: words('back') }}
            accessory={<StorePill known={store} />}
          />
        </div>
      }
    >
      <div className='mx-auto max-w-(--measure) px-(--gutter) pb-6 lg:pb-8'>
        {emulators.length === 0 ? (
          <EmptyState title={t('categoryEmptyTitle')} body={t('categoryEmptyBody', { category: t('emulators') })} />
        ) : (
          <LockupList
            listings={emulators}
            label={t('emulators')}
            getLabel={source('get')}
            hrefFor={(bundleId) => `/apps/${encodeURIComponent(bundleId)}`}
            labelWords={labelWordsOf(labels)}
            revealLabel={notices('reveal')}
          />
        )}
      </div>
      <JsonLd
        data={[
          collection(params.locale, {
            path: EMULATORS_HREF,
            name: t('emulators'),
            description: t('emulatorsLede'),
            items: appLinks(emulators)
          }),
          breadcrumbs(params.locale, [
            { name: t('games'), path: GAMES_HREF },
            { name: t('emulators'), path: EMULATORS_HREF }
          ])
        ]}
      />
    </HubChrome>
  )
}
