'use client'

import type * as React from 'react'
import { useTranslations } from 'next-intl'
import type { SourceView } from '@altshelf/constants/catalog'
import { AppIcon } from '@/components/storefront/app-icon'
import { HeroFrame } from '@/components/storefront/hero-frame'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { SourceIcon } from '@/components/storefront/source-icon'
import { CONTENT_CLEARANCE } from '@/modules/shell/clearance'
import type { ComingPage, PressedPage } from '@/modules/shell/coming-page'
import { Main } from '@/modules/shell/main'

/** `tintStyle`'s pair, of a colour the server has fitted already. White reads on every one of them. */
const pairOf = (ground: string): React.CSSProperties => ({ '--tint': ground, '--tint-foreground': 'oklch(1 0 0)' })

const artOf = (address: string | undefined, isHealthy: boolean | undefined): string | undefined =>
  isHealthy === false || address === '' ? undefined : address

/**
 * The room of the Get, which comes with the page. One that is drawn here would open a sheet that shuts as the page takes
 * the head's place, and which of its forms the page has, or that it has none, is more than a row knows.
 */
const GET_TO_COME = <span aria-hidden='true' className='h-9 desktop:h-7' />

type AppHeadProps = Extract<PressedPage, { kind: 'app' }>

function AppHead(props: AppHeadProps) {
  const notices = useTranslations('notices')
  const app = props.listing.app

  return (
    <HeroFrame
      variant='app'
      title={app.name}
      subtitle={app.subtitle}
      meta={app.developer}
      tint={props.ground === undefined ? undefined : pairOf(props.ground)}
      art={artOf(app.iconUrl, app.iconHealthy)}
      sensitive={app.sensitive}
      icon={<AppIcon app={app} size='hero' revealLabel={notices('reveal')} />}
      top={props.top}
      actions={GET_TO_COME}
    />
  )
}

interface SourceHeadProps {
  source: SourceView
}

function SourceHead(props: SourceHeadProps) {
  const source = props.source

  return (
    <HeroFrame
      variant='source'
      title={source.name}
      subtitle={source.subtitle}
      art={artOf(source.iconUrl, source.iconHealthy)}
      sensitive={source.sensitive}
      icon={<SourceIcon source={source} size='hero' className='size-32 tablet:size-40 desktop:size-48.5' />}
      actions={GET_TO_COME}
    />
  )
}

interface ComingHeadProps {
  page: ComingPage
}

/** The head of a page that is on its way, in the place that page will have. The page's own then takes it. */
export function ComingHead(props: ComingHeadProps) {
  const page = props.page

  return (
    <div data-slot='coming-head' className='min-h-dvh bg-background'>
      <Main className={CONTENT_CLEARANCE} aria-busy>
        {page.kind === 'app' ? <AppHead {...page} /> : null}
        {page.kind === 'source' ? <SourceHead source={page.source} /> : null}
        {page.kind === 'tab' ? (
          <div className={PAGE_TITLE_INSET}>
            <PageTitle title={page.title} />
          </div>
        ) : null}
      </Main>
    </div>
  )
}
