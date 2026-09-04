import Link from 'next/link'
import { Key01Icon, UserLock01Icon } from '@hugeicons/core-free-icons'
import { storesFor } from '@altshelf/constants/stores'
import { normalizeCategory } from '@altshelf/core/categories'
import { collapseEntitlements, describePrivacyKey } from '@altshelf/core/permissions'
import { buttonVariants } from '@altshelf/ui/components/button'
import { AppRow } from '@/components/storefront/app-row'
import { type PermissionCard, Permissions } from '@/components/storefront/permissions'
import { Ribbon, type RibbonItem } from '@/components/storefront/ribbon'
import { Screenshots } from '@/components/storefront/screenshots'
import { SectionHeader } from '@/components/storefront/section-header'
import { Text } from '@/components/storefront/text'
import type { AppDetail, SourceDetail } from '@/data/types'
import { formatDate, formatSize } from '@/modules/shell/locale'
import { CATEGORY_LABELS, FACTS, SCREENSHOT_LABELS, STORE_LABELS, STOREFRONT } from '@/modules/storefront/copy'
import { InstallActions } from '@/modules/storefront/install-actions'

/**
 * Everything an app's own page shows below its title.
 *
 * The permission keys never reach the screen. `@altshelf/core/permissions` turns an entitlement like
 * `com.apple.developer.carplay-audio` into a name and a sentence and collapses the ones nobody can explain into a
 * single row — constraint 11 keeps reverse-DNS off the page, and a wall of it would bury the two entries a reader
 * might actually care about.
 */
interface AppDetailViewProps {
  detail: AppDetail
  source: SourceDetail
  versionsHref: string
}

function permissionCards(detail: AppDetailViewProps['detail']): PermissionCard[] {
  const cards: PermissionCard[] = []

  const privacy = Object.entries(detail.privacy)
  if (privacy.length > 0) {
    cards.push({
      icon: UserLock01Icon,
      title: 'Privacy',
      text: `${detail.listing.app.name} may ask to use the following.`,
      items: privacy.map(([key, usage]) => {
        const described = describePrivacyKey(key, usage)
        return { name: described.name, description: described.description }
      })
    })
  }

  const entitlements = collapseEntitlements(detail.entitlements)
  if (entitlements.length > 0) {
    cards.push({
      icon: Key01Icon,
      title: 'Entitlements',
      text: 'Extra permissions that grant access to system services, some of them sensitive.',
      items: entitlements.map((entry) => ({ name: entry.name, description: entry.description }))
    })
  }

  return cards
}

function facts(detail: AppDetailViewProps['detail']): RibbonItem[] {
  const items: RibbonItem[] = []
  const latest = detail.latest

  if (latest?.version !== undefined) {
    items.push({ label: FACTS.version, value: latest.version })
  }
  if (latest?.size !== undefined) {
    items.push({ label: FACTS.size, value: formatSize(latest.size) })
  }
  if (latest?.minOs !== undefined) {
    items.push({ label: FACTS.requires, value: `iOS ${latest.minOs}` })
  }
  if (latest?.date !== undefined) {
    items.push({ label: FACTS.updated, value: formatDate(latest.date) })
  }
  for (const store of storesFor(detail.listing.kinds)) {
    items.push({ label: FACTS.installs, value: STORE_LABELS[store], stores: [store] })
  }
  // Named before the category, as the reference does and as apps.apple.com does: who published an app is what a
  // reader is deciding to trust, and a row only ever falls back to it when an app has no subtitle.
  if (detail.listing.app.developer !== undefined) {
    items.push({ label: FACTS.developer, value: detail.listing.app.developer })
  }
  if (detail.listing.app.category !== undefined) {
    items.push({ label: FACTS.category, value: CATEGORY_LABELS[normalizeCategory(detail.listing.app.category)] })
  }

  return items
}

export function AppDetailView(props: AppDetailViewProps) {
  const cards = permissionCards(props.detail)

  return (
    <div data-slot='app-detail' className='mx-auto flex max-w-7xl flex-col gap-8 px-4 pb-12 lg:px-10'>
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <AppRow listing={props.detail.listing} label={STOREFRONT.get} heading morph className='min-w-64 flex-1' />
        <InstallActions
          feedUrl={props.source.feedUrl}
          label={STOREFRONT.install}
          title={`${STOREFRONT.install} ${props.detail.listing.app.name}`}
        />
      </div>

      <Ribbon items={facts(props.detail)} />

      {props.detail.screenshots.length === 0 ? null : (
        <Screenshots
          screenshots={props.detail.screenshots}
          appName={props.detail.listing.app.name}
          label={STOREFRONT.screenshots}
          deviceLabels={SCREENSHOT_LABELS}
          closeLabel={STOREFRONT.close}
        />
      )}

      {props.detail.description === undefined ? null : (
        <section>
          {/* The publisher's own words, clamped rather than truncated: a description is often the only thing that
              says what the app is, and cutting it at three lines with no way back is worse than a control. */}
          <Text clamp={5} moreLabel='More'>
            {props.detail.description}
          </Text>
        </section>
      )}

      {cards.length === 0 ? null : (
        <section>
          <SectionHeader title={STOREFRONT.privacy} level={2} />
          <Permissions cards={cards} okLabel={STOREFRONT.privacyOk} />
        </section>
      )}

      <div>
        <Link href={props.versionsHref} className={buttonVariants({ variant: 'outline' })}>
          {STOREFRONT.versionHistory}
        </Link>
      </div>
    </div>
  )
}
