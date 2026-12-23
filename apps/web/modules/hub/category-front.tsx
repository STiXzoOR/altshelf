import { getTranslations } from 'next-intl/server'
import type { Flag } from '@altshelf/constants/catalog'
import type { HealthLabels } from '@/components/storefront/health-dot'
import { HeroCarousel } from '@/components/storefront/hero-carousel'
import { LockupColumns } from '@/components/storefront/lockup-columns'
import { SectionHeader } from '@/components/storefront/section-header'
import { Shelf } from '@/components/storefront/shelf'
import { SourceCard } from '@/components/storefront/source-card'
import type { TrustLabels } from '@/components/storefront/trust-badge'
import type { CategoryFront } from '@/data/hub-types'
import { labelWordsOf } from '@/modules/shell/labels'

/** The canonical page for an app. The bundle id is encoded: feeds publish ids with characters a path must escape. */
const hrefFor = (bundleId: string): string => `/apps/${encodeURIComponent(bundleId)}`

/** Every shelf below the hero skips its layout and paint until it comes near the viewport, as on the front. */
const BELOW_FOLD = '[content-visibility:auto] [contain-intrinsic-size:auto_40rem]'

/** §20.6: chart cards two across below `lg`, four from it and five from `xl`, at 20 and 24 between. */
const CHART_COLUMNS = 'shelf-cols-2 lg:shelf-cols-4 xl:shelf-cols-5'
const CHART_GAP = 'shelf-gap-5 lg:shelf-gap-6'

/**
 * `apps.apple.com`'s grouping page (spec §20.8), read from its DOM on 2026-09-06: the hero carousel of the
 * category's featured apps under the ambient background, then one lockup shelf after another, each with a title
 * and a way to all of it, and the chart cards at the foot. AltShelf's shelves are the catalogue's own: what is new
 * in the category, what the most sources carry in it, and the sources that carry the most of it.
 *
 * A server component, read once per request under the catalogue's cache tag.
 */
interface CategoryFrontViewProps {
  front: CategoryFront
  /** The category's name in the reader's words, which is the hero cards' eyebrow. */
  title: string
}

export async function CategoryFrontView(props: CategoryFrontViewProps) {
  const t = await getTranslations('hub')
  const words = await getTranslations('app')
  const source = await getTranslations('source')
  const labels = await getTranslations('labels')
  const notices = await getTranslations('notices')
  const front = props.front

  const trustLabels: TrustLabels = {
    official: source('trustOfficial'),
    developer: source('trustDeveloper'),
    community: source('trustCommunity'),
    unverified: source('trustUnverified')
  }
  const healthLabels: HealthLabels = {
    healthy: source('healthHealthy'),
    degraded: source('healthDegraded'),
    unreachable: source('healthUnreachable')
  }
  const flagLabels: Record<Flag, string> = {
    nsfw: notices('flagNsfw'),
    tweaked: notices('flagTweaked'),
    jailbreak: notices('flagJailbreak')
  }

  const columns = {
    getLabel: t('view'),
    labelWords: labelWordsOf(labels),
    revealLabel: notices('reveal'),
    hrefFor
  }
  const list = `/apps?category=${encodeURIComponent(front.category)}`

  return (
    <div data-slot='category-front' className='flex flex-col gap-8 sm:gap-7.5'>
      {front.featured.length === 0 ? null : (
        <HeroCarousel
          listings={front.featured}
          label={t('shelfFeatured')}
          eyebrowFor={() => props.title}
          hrefFor={hrefFor}
          labelWords={labelWordsOf(labels)}
          actionLabel={t('view')}
          revealLabel={notices('reveal')}
          // 45 under the card to the first shelf's title, as the grouping dump has: 15 here and the 30 between sections.
          className='sm:pb-3.75'
        />
      )}

      <section aria-label={t('shelfRecent')} className={BELOW_FOLD}>
        <SectionHeader title={t('shelfRecent')} href={`${list}&sort=recent`} linkLabel={t('seeAll')} level={2} />
        <LockupColumns listings={front.recent} label={t('shelfRecent')} {...columns} />
      </section>

      {front.popular.length === 0 ? null : (
        <section aria-label={t('shelfPopular')} className={BELOW_FOLD}>
          <SectionHeader title={t('shelfPopular')} href={list} linkLabel={t('seeAll')} level={2} />
          <LockupColumns listings={front.popular} label={t('shelfPopular')} {...columns} />
        </section>
      )}

      {front.sources.length === 0 ? null : (
        <section aria-label={t('shelfTopSources')} className={BELOW_FOLD}>
          <SectionHeader title={t('shelfTopSources')} href='/sources' linkLabel={t('seeAll')} level={2} />
          <Shelf label={t('shelfTopSources')} columns={CHART_COLUMNS} gap={CHART_GAP}>
            {front.sources.map((entry, index) => (
              <div key={entry.slug}>
                <SourceCard
                  source={entry}
                  href={`/sources/${entry.slug}`}
                  appCountLabel={source('appCount', { count: entry.appCount })}
                  trustLabels={trustLabels}
                  healthLabels={healthLabels}
                  flagLabels={flagLabels}
                  rank={index + 1}
                  actionLabel={t('view')}
                />
              </div>
            ))}
          </Shelf>
        </section>
      )}
    </div>
  )
}
