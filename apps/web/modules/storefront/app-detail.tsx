import { useFormatter, useTranslations } from 'next-intl'
import { Key01Icon, UserLock01Icon } from '@hugeicons/core-free-icons'
import type { StoreId } from '@altshelf/constants/catalog'
import { storesFor } from '@altshelf/constants/stores'
import { type Category, normalizeCategory } from '@altshelf/core/categories'
import { collapseEntitlements, describePrivacyKey } from '@altshelf/core/permissions'
import { buttonVariants } from '@altshelf/ui/components/button'
import { AppRow } from '@/components/storefront/app-row'
import { type PermissionCard, Permissions } from '@/components/storefront/permissions'
import { Ribbon, type RibbonItem } from '@/components/storefront/ribbon'
import { Screenshots } from '@/components/storefront/screenshots'
import { SectionHeader } from '@/components/storefront/section-header'
import { Text } from '@/components/storefront/text'
import type { AppDetail, SourceDetail } from '@/data/types'
import { Link } from '@/i18n/navigation'
import { formatSize } from '@/i18n/size'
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

/**
 * The eight categories in the App Store's words, keyed by the slug `normalizeCategory` returns.
 *
 * The slug is the right thing to store and the wrong thing to show: `photo-video` on screen is an identifier, and
 * constraint 11 keeps identifiers off the screen. Keyed by `Category` so a ninth category added to
 * `@altshelf/core/categories` fails to type-check until it has a key in the catalogue.
 */
const CATEGORY_KEYS: Record<Category, string> = {
  developer: 'categoryDeveloper',
  entertainment: 'categoryEntertainment',
  games: 'categoryGames',
  lifestyle: 'categoryLifestyle',
  other: 'categoryOther',
  'photo-video': 'categoryPhotoVideo',
  social: 'categorySocial',
  utilities: 'categoryUtilities'
}

/** The three clients, in the `settings` namespace's words, so the ribbon and the settings sheet say the same. */
const STORE_KEYS: Record<StoreId, string> = {
  pal: 'storePal',
  classic: 'storeClassic',
  sidestore: 'storeSidestore'
}

export function AppDetailView(props: AppDetailViewProps) {
  const t = useTranslations('app')
  const storefront = useTranslations('source')
  const notices = useTranslations('notices')
  const preferences = useTranslations('settings')
  const format = useFormatter()

  const detail = props.detail
  const latest = detail.latest
  const app = detail.listing.app

  const cards: PermissionCard[] = []
  const privacy = Object.entries(detail.privacy)
  if (privacy.length > 0) {
    cards.push({
      icon: UserLock01Icon,
      title: notices('privacyCard'),
      text: notices('privacyCardText', { name: app.name }),
      items: privacy.map((entry) => {
        const described = describePrivacyKey(entry[0], entry[1])
        return { name: described.name, description: described.description }
      })
    })
  }

  const entitlements = collapseEntitlements(detail.entitlements)
  if (entitlements.length > 0) {
    cards.push({
      icon: Key01Icon,
      title: notices('entitlements'),
      text: notices('entitlementsText'),
      items: entitlements.map((entry) => ({ name: entry.name, description: entry.description }))
    })
  }

  const facts: RibbonItem[] = []
  if (latest?.version !== undefined) {
    facts.push({ label: t('version'), value: latest.version })
  }
  if (latest?.size !== undefined) {
    facts.push({ label: t('size'), value: formatSize(format, latest.size) })
  }
  if (latest?.minOs !== undefined) {
    facts.push({ label: t('requires'), value: t('requiresOs', { version: latest.minOs }) })
  }
  if (latest?.date !== undefined) {
    facts.push({ label: t('updated'), value: format.dateTime(new Date(latest.date), 'short') })
  }
  for (const store of storesFor(detail.listing.kinds)) {
    facts.push({ label: t('installs'), value: preferences(STORE_KEYS[store]), stores: [store] })
  }
  // Named before the category, as the reference does and as apps.apple.com does: who published an app is what a
  // reader is deciding to trust, and a row only ever falls back to it when an app has no subtitle.
  if (app.developer !== undefined) {
    facts.push({ label: t('developer'), value: app.developer })
  }
  if (app.category !== undefined) {
    facts.push({ label: t('category'), value: t(CATEGORY_KEYS[normalizeCategory(app.category)]) })
  }

  return (
    <div data-slot='app-detail' className='mx-auto flex max-w-7xl flex-col gap-8 px-4 pb-12 lg:px-10'>
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <AppRow
          listing={detail.listing}
          label={storefront('get')}
          heading
          morph
          revealLabel={notices('reveal')}
          className='min-w-64 flex-1'
        />
        <InstallActions
          feedUrl={props.source.feedUrl}
          label={storefront('install')}
          title={storefront('installApp', { name: app.name })}
        />
      </div>

      <Ribbon items={facts} />

      {detail.screenshots.length === 0 ? null : (
        <Screenshots
          screenshots={detail.screenshots}
          appName={app.name}
          label={storefront('screenshots')}
          deviceLabels={{ iphone: t('screenshotIphone'), ipad: t('screenshotIpad') }}
          closeLabel={storefront('close')}
        />
      )}

      {detail.description === undefined ? null : (
        <section>
          {/* The publisher's own words, clamped rather than truncated: a description is often the only thing that
              says what the app is, and cutting it at three lines with no way back is worse than a control. */}
          <Text clamp={5} moreLabel={storefront('more')}>
            {detail.description}
          </Text>
        </section>
      )}

      {cards.length === 0 ? null : (
        <section>
          <SectionHeader title={notices('privacy')} level={2} />
          <Permissions cards={cards} okLabel={notices('privacyOk')} />
        </section>
      )}

      <div>
        <Link href={props.versionsHref} className={buttonVariants({ variant: 'outline' })}>
          {storefront('versionHistory')}
        </Link>
      </div>
    </div>
  )
}
