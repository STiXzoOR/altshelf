'use client'

import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { buttonVariants } from '@altshelf/ui/components/button'
import { IntentLink } from '@/components/storefront/intent-link'
import { PageMessage } from '@/components/storefront/page-message'
import { HubChrome } from '@/modules/hub/chrome'
import { SEARCH_HREF } from '@/modules/shell/tabs'

/** Not in any other page's first load: Next has this page ready beside every page of the site. */
const ClosestMatches = dynamic(() => import('@/modules/hub/closest-matches').then((module) => module.ClosestMatches), {
  ssr: false
})

/**
 * What every address nobody has answers with (redesign §5), in the site's own chrome with nothing lit in it.
 *
 * On the client, because Next renders it beside each page before that page has said which language it is in, and the
 * words are in the provider already.
 */
export function NotFoundPage() {
  const t = useTranslations('hub')

  return (
    <HubChrome
      hero={
        <PageMessage title={t('notFoundTitle')} body={t('notFoundBody')}>
          <IntentLink href='/' className={buttonVariants()}>
            {t('goToday')}
          </IntentLink>
          <IntentLink
            data-slot='not-found-search'
            href={SEARCH_HREF}
            className={buttonVariants({ variant: 'secondary' })}
          >
            {t('goSearch')}
          </IntentLink>
        </PageMessage>
      }
    >
      <div className='mx-auto max-w-(--measure) px-(--gutter) pb-8'>
        <ClosestMatches label={t('closestMatches')} />
      </div>
    </HubChrome>
  )
}
