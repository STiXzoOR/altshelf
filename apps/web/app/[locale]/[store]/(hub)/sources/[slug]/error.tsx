'use client'

import { useTranslations } from 'next-intl'
import { FailedPage } from '@/modules/hub/failed-page'

/** What a reader sees when a source's page cannot be read. */
interface StorefrontErrorProps {
  retry: () => void
}

export default function StorefrontError(props: StorefrontErrorProps) {
  const t = useTranslations('hub')

  return <FailedPage title={t('errorTitle')} onRetry={props.retry} />
}
