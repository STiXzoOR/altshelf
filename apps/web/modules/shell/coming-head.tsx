'use client'

import type * as React from 'react'
import { useTranslations } from 'next-intl'
import { AppIcon } from '@/components/storefront/app-icon'
import { GetButton } from '@/components/storefront/get-flow'
import { HeroFrame } from '@/components/storefront/hero-frame'
import { CONTENT_CLEARANCE } from '@/modules/shell/clearance'
import type { ComingApp } from '@/modules/shell/coming-app'
import { Main } from '@/modules/shell/main'
import { appTarget } from '@/modules/storefront/get-links'

interface ComingHeadProps {
  app: ComingApp
}

/** `tintStyle`'s pair, of a colour the server has fitted already. White reads on every one of them. */
const pairOf = (ground: string): React.CSSProperties => ({ '--tint': ground, '--tint-foreground': 'oklch(1 0 0)' })

/** An app's head as a row knows it, in the place its page will have. The page's own (`app-detail.tsx`) then takes it. */
export function ComingHead(props: ComingHeadProps) {
  const t = useTranslations('source')
  const notices = useTranslations('notices')
  const listing = props.app.listing
  const app = listing.app

  return (
    <div data-slot='coming-head' className='min-h-dvh bg-background'>
      <Main className={CONTENT_CLEARANCE} aria-busy>
        <HeroFrame
          variant='app'
          title={app.name}
          subtitle={app.subtitle}
          meta={app.developer}
          tint={props.app.ground === undefined ? undefined : pairOf(props.app.ground)}
          art={app.iconHealthy === false || app.iconUrl === '' ? undefined : app.iconUrl}
          sensitive={app.sensitive}
          icon={<AppIcon app={app} size='hero' revealLabel={notices('reveal')} />}
          actions={<GetButton target={appTarget(listing, props.app.source)} label={t('get')} tone='header' />}
        />
      </Main>
    </div>
  )
}
