'use client'

import { useTranslations } from 'next-intl'
import { Button } from '@altshelf/ui/components/button'
import { PageMessage } from '@/components/storefront/page-message'

/**
 * What a reader sees when a hub page cannot be read, or the sidebar's categories cannot, which every page waits for: a
 * boundary does not catch the layout beside it, so this one stands above `(hub)/layout.tsx`.
 *
 * It says nothing about why. The reasons are a database that is unreachable and a query that failed, and neither
 * is something a visitor can act on — constraint 11 also keeps the technical detail off the screen. Retrying is
 * the one useful thing on offer, so it is the only thing here. Modelled on the storefront's own boundary, which
 * sits closer to a source's pages and wins there.
 */
interface HubErrorProps {
  reset: () => void
}

export default function HubError(props: HubErrorProps) {
  const t = useTranslations('hub')

  return (
    <PageMessage title={t('errorTitle')}>
      <Button variant='secondary' onClick={props.reset}>
        {t('retry')}
      </Button>
    </PageMessage>
  )
}
