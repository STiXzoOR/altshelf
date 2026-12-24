'use client'

import { useTranslations } from 'next-intl'
import { Button, buttonVariants } from '@altshelf/ui/components/button'
import { IntentLink } from '@/components/storefront/intent-link'
import { PageMessage } from '@/components/storefront/page-message'

/**
 * A page that could not be read, which both error boundaries show.
 *
 * It says nothing about why: a visitor can act on none of the reasons, and constraint 11 keeps them off the screen. It
 * stands outside the site's chrome, so it is the page's main part itself, keeps clear of an iPhone's clock, and has the
 * way home that the chrome would have.
 */
interface FailedPageProps {
  title: string
  /** Asks the server again. Next's `reset` only draws the answer that failed once more. */
  onRetry: () => void
}

export function FailedPage(props: FailedPageProps) {
  const t = useTranslations('hub')

  return (
    <main id='main' className='pt-[env(safe-area-inset-top)]'>
      <div role='alert'>
        <PageMessage title={props.title}>
          <Button onClick={props.onRetry}>{t('retry')}</Button>
          <IntentLink href='/' className={buttonVariants({ variant: 'secondary' })}>
            {t('goToday')}
          </IntentLink>
        </PageMessage>
      </div>
    </main>
  )
}
