import { Suspense } from 'react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { PlusSignIcon } from '@hugeicons/core-free-icons'
import { buttonVariants } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import { Skeleton } from '@altshelf/ui/components/skeleton'
import { cn } from '@altshelf/ui/lib/utils'
import { submitSource } from '@/actions/submit-source'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { Link } from '@/i18n/navigation'
import { HubChrome } from '@/modules/hub/chrome'
import { DirectoryResults } from '@/modules/hub/directory-results'
import { pageMetadata } from '@/modules/storefront/metadata'
import { SubmitDialog } from '@/modules/submit/submit-dialog'

export async function generateMetadata(props: PageProps<'/[locale]/sources'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return pageMetadata({ title: t('sourcesTitle'), description: t('sourcesLede'), canonical: '/sources' })
}

/** What the shell shows while the directory is on its way: the filter, the count, then a grid of cards (§19.3). */
function DirectorySkeleton() {
  return (
    <div data-slot='sources-skeleton' className='flex flex-col gap-6'>
      <div className='flex items-center justify-between gap-3'>
        <Skeleton className='h-9 w-full max-w-md rounded-lg' />
        <Skeleton className='h-4 w-20' />
      </div>
      <div className='mt-5.25 grid grid-cols-2 gap-5 lg:grid-cols-4 lg:gap-6 xl:grid-cols-5'>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((card) => (
          <Skeleton key={card} className='aspect-square w-full rounded-2xl' />
        ))}
      </div>
    </div>
  )
}

/**
 * The directory, as Top Charts (§19.7).
 *
 * The title, the lede and the Submit link are the static shell; the filter and the cards read the address and
 * stream in under `Suspense`, so the page prerenders and a visitor arriving on `?trust=developer&page=2` still
 * sees that page in the HTML.
 */
export default async function Directory(props: PageProps<'/[locale]/sources'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return (
    <HubChrome
      section='sources'
      hero={
        <div className={cn('mx-auto max-w-7xl', PAGE_TITLE_INSET)}>
          <PageTitle
            title={t('sourcesTitle')}
            trailing={
              // The page's one action, as a secondary pill beside the title: a plus, as iOS puts on a list that
              // can be added to. The directory repeats it as a row at its foot for the reader who scrolled looking.
              // The address opens the dialog mounted below (2026-09-07), so the directory stays behind the form.
              <Link href='/sources?submit=true' className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
                <Icon icon={PlusSignIcon} size={16} strokeWidth={2.5} data-icon='inline-start' />
                {t('submitLink')}
              </Link>
            }
          />
        </div>
      }
    >
      {/* The control row 8 under the title box below lg and 16 from it, as the charts dump pads its section. */}
      <div className='mx-auto flex max-w-7xl flex-col gap-6 px-6.25 pt-2 pb-6 lg:px-10 lg:pt-4 lg:pb-8'>
        <Suspense fallback={<DirectorySkeleton />}>
          <DirectoryResults searchParams={props.searchParams} />
        </Suspense>
      </div>
      {/* Submitting a source (§10) is a dialog over this page, open when the address says `?submit=true`. */}
      <SubmitDialog action={submitSource} />
    </HubChrome>
  )
}
