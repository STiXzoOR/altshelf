import type * as React from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import type { Listing } from '@altshelf/constants/catalog'
import { HealthDot, type HealthLabels } from '@/components/storefront/health-dot'
import { Hero } from '@/components/storefront/hero'
import { Ribbon, type RibbonItem } from '@/components/storefront/ribbon'
import { SourceIcon } from '@/components/storefront/source-icon'
import { TrustBadge, type TrustLabels } from '@/components/storefront/trust-badge'
import type { SourceDetail } from '@/data/types'

/**
 * The source's hero (§19.6, §19.7): the header image or the icon blurred over the publisher's colour, the round
 * icon tile, the name, the subtitle, trust and health as the meta line, the page's actions, and the ribbon.
 *
 * Trust and health lead the meta because they are the two things a visitor cannot learn from the feed itself: the
 * feed says what the publisher wants it to say, and these say what a reviewer decided and what the last index run
 * found.
 *
 * The ribbon counts what the source carries — apps, PAL, sideload, news, updated — and leaves out anything at
 * zero, because "0 news" is a fact about the page rather than about the source.
 *
 * It is the chrome's `hero`, so the nav bar takes the name over as this scrolls away.
 */
interface SourceHeaderProps {
  source: SourceDetail
  listings: readonly Listing[]
  newsCount: number
  /** Add to AltStore and Share, built by the page that owns the install sheet. */
  actions: React.ReactNode
}

export function SourceHeader(props: SourceHeaderProps) {
  const t = useTranslations('source')
  const format = useFormatter()
  const source = props.source

  // Keyed by the values `CONTEXT.md` fixes, so a fifth trust level fails to type-check until it has words.
  const trustLabels: TrustLabels = {
    official: t('trustOfficial'),
    developer: t('trustDeveloper'),
    community: t('trustCommunity'),
    unverified: t('trustUnverified')
  }
  const healthLabels: HealthLabels = {
    healthy: t('healthHealthy'),
    degraded: t('healthDegraded'),
    unreachable: t('healthUnreachable')
  }

  const pal = props.listings.filter((listing) => listing.kinds.includes('pal')).length
  const sideload = props.listings.filter((listing) => listing.kinds.includes('ipa')).length

  const facts: RibbonItem[] = []
  if (source.appCount > 0) {
    facts.push({ label: t('ribbonApps'), value: format.number(source.appCount) })
  }
  if (pal > 0) {
    facts.push({ label: t('ribbonPal'), value: format.number(pal), stores: ['pal'] })
  }
  if (sideload > 0) {
    facts.push({ label: t('ribbonSideload'), value: format.number(sideload), stores: ['classic', 'sidestore'] })
  }
  if (props.newsCount > 0) {
    facts.push({ label: t('ribbonNews'), value: format.number(props.newsCount) })
  }
  if (source.lastIndexedAt !== undefined) {
    // A word or two in the value and the rest in the sub line, as the App Store's own ribbon does: "5 September
    // 2026" as one value filled a phone's ribbon and was cut mid-word at the column's edge.
    const read = new Date(source.lastIndexedAt)
    facts.push({
      label: t('ribbonUpdated'),
      value: format.dateTime(read, { day: 'numeric', month: 'short' }),
      sub: format.dateTime(read, { year: 'numeric' })
    })
  }

  return (
    <Hero
      variant='source'
      title={source.name}
      subtitle={source.subtitle}
      tint={source.tint}
      art={source.headerUrl ?? source.iconUrl}
      icon={<SourceIcon source={source} size='hero' className='size-full' />}
      meta={
        <>
          <TrustBadge trust={source.trust} labels={trustLabels} />
          <HealthDot health={source.health} labels={healthLabels} labelled className='text-tint-foreground' />
        </>
      }
      actions={props.actions}
      ribbon={facts.length === 0 ? undefined : <Ribbon items={facts} onTint />}
    />
  )
}
