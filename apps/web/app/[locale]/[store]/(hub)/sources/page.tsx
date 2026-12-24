import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { PlusSignIcon } from '@hugeicons/core-free-icons'
import { buttonVariants } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import { Skeleton } from '@altshelf/ui/components/skeleton'
import { cn } from '@altshelf/ui/lib/utils'
import { submitSource } from '@/actions/submit-source'
import { JsonLd } from '@/components/json-ld'
import { IntentLink } from '@/components/storefront/intent-link'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { HubChrome } from '@/modules/hub/chrome'
import { directoryPlace, DirectoryResults } from '@/modules/hub/directory-results'
import { breadcrumbs } from '@/modules/seo/structured-data'
import { storeOf } from '@/modules/shell/store-cookie'
import { StorePill } from '@/modules/shell/store-pill'
import { pageMetadata } from '@/modules/storefront/metadata'
import { SubmitDialog } from '@/modules/submit/submit-dialog'

/** The address is the page's state, so it is rendered per query, and the edge keeps each (ADR 0048). */
export const dynamic = 'force-dynamic'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/sources'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  const place = await directoryPlace(props.searchParams)

  return pageMetadata({
    title: place.page === 1 ? t('sourcesTitle') : t('metaPage', { title: t('sourcesTitle'), page: place.page }),
    description: t('sourcesLede'),
    canonical: place.path,
    picture: '/sources'
  })
}

/** What the shell shows while the directory is on its way: the filter, the count, then a grid of cards (§19.3). */

/**
 * The directory, as Top Charts (§19.7).
 *
 * The title, the lede and the Submit link are the static shell; the filter and the cards read the address and
 * awaited by the page, so a visitor arriving on `?trust=developer&page=2` still
 * sees that page in the HTML.
 */
export default async function Directory(props: PageProps<'/[locale]/[store]/sources'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return (
    <HubChrome
      section='sources'
      hero={
        <div className={cn('mx-auto max-w-(--measure)', PAGE_TITLE_INSET)}>
          <PageTitle
            title={t('sourcesTitle')}
            accessory={<StorePill known={storeOf(params.store)} />}
            trailing={
              // The page's one action, as a secondary pill beside the title: a plus, as iOS puts on a list that
              // can be added to. The directory repeats it as a row at its foot for the reader who scrolled looking.
              // The address opens the dialog mounted below (2026-09-07), so the directory stays behind the form.
              <IntentLink href='/sources?submit=true' className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
                <Icon icon={PlusSignIcon} size={16} strokeWidth={2.5} data-icon='inline-start' />
                {t('submitLink')}
              </IntentLink>
            }
          />
        </div>
      }
    >
      {/* The control row 8 under the title box below lg and 16 from it, as the charts dump pads its section. */}
      <div className='mx-auto flex max-w-(--measure) flex-col gap-6 px-(--gutter) pt-2 pb-6 lg:pt-4 lg:pb-8'>
        {await DirectoryResults({ searchParams: props.searchParams, store: storeOf(params.store) })}
      </div>
      <JsonLd data={[breadcrumbs([{ name: t('sourcesTitle'), path: '/sources' }])]} />
      {/* Submitting a source (§10) is a dialog over this page, open when the address says `?submit=true`. */}
      <SubmitDialog action={submitSource} />
    </HubChrome>
  )
}
