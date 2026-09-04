import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { submitSource } from '@/actions/submit-source'
import { SectionHeader } from '@/components/storefront/section-header'
import { HubChrome } from '@/modules/hub/chrome'
import { pageMetadata } from '@/modules/storefront/metadata'
import { SubmitForm } from '@/modules/submit/form'

export async function generateMetadata(props: PageProps<'/[locale]/submit'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('submit')

  return pageMetadata({ title: t('title'), description: t('lede'), canonical: '/submit' })
}

/**
 * Where a stranger proposes a source (spec §10).
 *
 * A static shell around one client island. The page reads nothing from the catalogue, so it is prerendered like
 * every other hub page; the island carries the form and is handed the server action, which is the only thing on
 * this route that runs on the server per request.
 */
export default async function Submit(props: PageProps<'/[locale]/submit'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('submit')

  return (
    <HubChrome section='sources'>
      <div className='mx-auto flex max-w-2xl flex-col gap-8 px-4 py-6 lg:px-10 lg:py-10'>
        <header className='flex flex-col gap-3'>
          <SectionHeader title={t('title')} level={1} />
          <p className='text-lg text-muted-foreground'>{t('lede')}</p>
        </header>

        <SubmitForm action={submitSource} />
      </div>
    </HubChrome>
  )
}
