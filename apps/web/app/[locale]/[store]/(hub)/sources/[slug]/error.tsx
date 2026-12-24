'use client'

import { useTranslations } from 'next-intl'
import { Button } from '@altshelf/ui/components/button'
import { EmptyState } from '@/components/storefront/empty-state'

/**
 * What a reader sees when a storefront cannot be read.
 *
 * It says nothing about why. The reasons are a database that is unreachable and a feed the last run could not
 * parse, and neither is something a visitor can act on — constraint 11 also keeps the technical detail off the
 * screen. Retrying is the one useful thing on offer, so it is the only thing here.
 */
interface StorefrontErrorProps {
  reset: () => void
}

export default function StorefrontError(props: StorefrontErrorProps) {
  const t = useTranslations('hub')
  const words = useTranslations('source')

  return (
    <div className='mx-auto max-w-(--measure) px-(--gutter) py-16'>
      <EmptyState
        title={words('errorTitle')}
        body={t('errorBody')}
        action={
          <Button variant='outline' size='sm' onClick={props.reset}>
            {t('retry')}
          </Button>
        }
      />
    </div>
  )
}
