'use client'

import { useTranslations } from 'next-intl'
import { FailedPage } from '@/modules/hub/failed-page'

/**
 * What a reader sees when a hub page cannot be read, or the sidebar's categories cannot, which every page waits for: a
 * boundary does not catch the layout beside it, so this one stands above `(hub)/layout.tsx`. The storefront's own sits
 * closer to a source's pages and wins there.
 */
interface HubErrorProps {
  retry: () => void
}

export default function HubError(props: HubErrorProps) {
  const t = useTranslations('hub')

  return <FailedPage title={t('errorTitle')} onRetry={props.retry} />
}
