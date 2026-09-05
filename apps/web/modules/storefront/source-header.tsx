import type * as React from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import type { Listing } from '@altshelf/constants/catalog'
import { HealthDot, type HealthLabels } from '@/components/storefront/health-dot'
import { Ribbon, type RibbonItem } from '@/components/storefront/ribbon'
import { SourceIcon } from '@/components/storefront/source-icon'
import { TrustBadge, type TrustLabels } from '@/components/storefront/trust-badge'
import type { SourceDetail } from '@/data/types'

/**
 * A source's title, as `apps.apple.com`'s developer page opens (spec §20.8): the round mark at 40px before the
 * name at the large-title role, the trust badge and the health dot after it, the subtitle as the lede, and the
 * Add and Share controls in the title's trailing slot — then the fact ribbon, 13px under, as the product page
 * carries its information ribbon under the hero.
 *
 * It sits where every hub page's title sits, in the chrome's `hero` slot, so the phone's nav bar takes the name
 * over as it scrolls away.
 */
interface SourceHeaderProps {
  source: SourceDetail
  listings: readonly Listing[]
  newsCount: number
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
    <>
      <header
        data-slot='source-title'
        className='flex flex-col gap-4 py-2.75 sm:flex-row sm:items-end sm:justify-between sm:gap-6'
      >
        <div className='flex min-w-0 items-center gap-3'>
          <span data-slot='source-title-mark' className='size-10 shrink-0'>
            <SourceIcon source={source} size='tile' className='size-full' />
          </span>
          <div className='min-w-0'>
            <div className='flex flex-wrap items-center gap-x-2.5 gap-y-1'>
              <h1 data-slot='source-title-name' className='text-large-title font-bold text-balance'>
                {source.name}
              </h1>
              <TrustBadge trust={source.trust} labels={trustLabels} />
              <HealthDot health={source.health} labels={healthLabels} labelled />
            </div>
            {source.subtitle === undefined ? null : (
              <p data-slot='source-title-lede' className='mt-1 text-body text-muted-foreground'>
                {source.subtitle}
              </p>
            )}
          </div>
        </div>
        <div data-slot='source-title-actions' className='flex shrink-0 flex-wrap items-center gap-2.5'>
          {props.actions}
        </div>
      </header>
      {facts.length === 0 ? null : (
        <div data-slot='source-facts' className='pt-3.25 pb-4'>
          <Ribbon items={facts} />
        </div>
      )}
    </>
  )
}
