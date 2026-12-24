import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { LogoMark } from '@altshelf/ui/brand/logo-mark'
import { buttonVariants } from '@altshelf/ui/components/button'
import { IntentLink } from '@/components/storefront/intent-link'
import { HubChrome } from '@/modules/hub/chrome'
import { OfflineRetry } from '@/modules/shell/offline-retry'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/offline'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('pwa')

  return { title: t('offlineTitle'), robots: { index: false } }
}

/**
 * What stands in, without a network, for a page the reader never opened (redesign spec §7.4).
 *
 * The service worker keeps it from its installation and shows it at the address that was asked for. The chrome is around
 * it, because the way on is to a page that was opened.
 */
export default async function Offline(props: PageProps<'/[locale]/[store]/offline'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('pwa')
  const hub = await getTranslations('hub')

  return (
    <HubChrome isOfflinePage>
      <div className='mx-auto flex max-w-md flex-col items-center px-(--gutter) py-32 text-center'>
        <LogoMark size={72} />
        <h1 className='mt-6 text-large-title font-bold'>{t('offlineTitle')}</h1>
        <p className='mt-1 text-body text-muted-foreground'>{t('offlineBody')}</p>
        <div className='mt-6 flex flex-wrap justify-center gap-3'>
          <IntentLink
            href='/'
            className={buttonVariants({
              variant: 'filled',
              size: 'lg',
              className: 'relative after:absolute after:-inset-1'
            })}
          >
            {t('offlineToday')}
          </IntentLink>
          <OfflineRetry label={hub('retry')} />
        </div>
      </div>
    </HubChrome>
  )
}
