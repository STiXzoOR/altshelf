import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { LogoMark } from '@altshelf/ui/brand/logo-mark'
import { HubChrome } from '@/modules/hub/chrome'
import { SharedLink } from '@/modules/share/shared-link'

/** The same for everybody: what was shared is read in the browser, and never here. */
export const dynamic = 'error'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/share'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('share')

  return { title: t('title'), robots: { index: false } }
}

/**
 * Where a link shared to the installed app arrives (the manifest's `share_target`), on Android and in desktop Chrome.
 * iOS has no way to share to a web app.
 */
export default async function SharePage(props: PageProps<'/[locale]/[store]/share'>) {
  const params = await props.params
  setRequestLocale(params.locale)

  return (
    <HubChrome>
      <div className='mx-auto flex max-w-md flex-col items-center px-(--gutter) py-32 text-center'>
        <LogoMark size={72} />
        <SharedLink />
      </div>
    </HubChrome>
  )
}
