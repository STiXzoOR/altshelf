import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server'
import { buttonVariants } from '@altshelf/ui/components/button'
import { AppRow } from '@/components/storefront/app-row'
import { AvailableFrom } from '@/components/storefront/available-from'
import type { HealthLabels } from '@/components/storefront/health-dot'
import { NoticeGate } from '@/components/storefront/notice-gate'
import { Ribbon, type RibbonItem } from '@/components/storefront/ribbon'
import { Screenshots } from '@/components/storefront/screenshots'
import { Text } from '@/components/storefront/text'
import { hub } from '@/data/hub'
import { Link } from '@/i18n/navigation'
import { publisherText } from '@/i18n/publisher-text'
import { formatSize } from '@/i18n/size'
import { categoryKey } from '@/modules/hub/categories'
import { HubChrome } from '@/modules/hub/chrome'
import { pageMetadata } from '@/modules/storefront/metadata'

/** The bundle id is a path segment written by a stranger, so it arrives encoded and is decoded once, here. */
const idOf = (raw: string): string => decodeURIComponent(raw)

export async function generateMetadata(props: PageProps<'/[locale]/apps/[bundleId]'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)

  const app = await hub().canonicalApp(idOf(params.bundleId))
  if (app === null) {
    return {}
  }
  const t = await getTranslations('app')

  return pageMetadata({
    title: app.listing.app.name,
    description: app.listing.app.subtitle ?? app.description ?? t('carriedBy', { count: app.carriers.length }),
    canonical: `/apps/${params.bundleId}`
  })
}

/**
 * One app, whoever carries it.
 *
 * The page only the hub can render: the canonical listing's words and artwork at the top, and every source that
 * offers it underneath. The bundle id is the address and never the text — constraint 11.
 */
export default async function AppPage(props: PageProps<'/[locale]/apps/[bundleId]'>) {
  const params = await props.params
  setRequestLocale(params.locale)

  const bundleId = idOf(params.bundleId)
  const app = await hub().canonicalApp(bundleId)
  if (app === null) {
    notFound()
  }

  const t = await getTranslations('app')
  const words = await getTranslations('source')
  const notices = await getTranslations('notices')
  const format = await getFormatter()

  /** The flags in the `notices` namespace's words, keyed by the flag `CONTEXT.md` fixes. */
  const flagKeys: Record<string, string> = { nsfw: 'flagNsfw', tweaked: 'flagTweaked', jailbreak: 'flagJailbreak' }

  const latest = app.latest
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
  if (app.listing.app.developer !== undefined) {
    facts.push({ label: t('developer'), value: app.listing.app.developer })
  }
  if (app.listing.app.category !== undefined) {
    facts.push({ label: t('category'), value: t(categoryKey(app.listing.app.category)) })
  }

  const healthLabels: HealthLabels = {
    healthy: words('healthHealthy'),
    degraded: words('healthDegraded'),
    unreachable: words('healthUnreachable')
  }

  // The publisher's own words, in the reader's language where the feed carries them, tagged with the language
  // they are actually in. §18.4.
  const description = publisherText(app.description, app.localized, 'description', params.locale)

  return (
    <HubChrome section='apps'>
      <div className='mx-auto flex max-w-7xl flex-col gap-8 px-4 py-6 lg:px-10 lg:py-10'>
        {/* §9 binds the hub as well as a source page. The flags are the union of the carrying sources', which is
            what the catalogue row already stores: an app is as flagged as the most flagged source offering it. */}
        {app.flags.map((flag) => (
          <NoticeGate key={flag} notice={flag}>
            <p>{notices('flagged', { label: notices(flagKeys[flag] ?? flag) })}</p>
          </NoticeGate>
        ))}

        <AppRow listing={app.listing} label={t('view')} heading morph revealLabel={notices('reveal')} />

        <Ribbon items={facts} />

        {app.screenshots.length === 0 ? null : (
          <Screenshots
            screenshots={app.screenshots}
            appName={app.listing.app.name}
            label={words('screenshots')}
            deviceLabels={{ iphone: t('screenshotIphone'), ipad: t('screenshotIpad') }}
            closeLabel={words('close')}
          />
        )}

        {description === undefined ? null : (
          <section>
            <Text
              clamp={5}
              moreLabel={words('more')}
              {...(description.locale === undefined ? {} : { lang: description.locale })}
            >
              {description.text}
            </Text>
          </section>
        )}

        <AvailableFrom
          carriers={app.carriers}
          heading={t('availableFrom')}
          installLabel={words('get')}
          canonicalLabel={t('recommended')}
          healthLabels={healthLabels}
        />

        <div>
          <Link href={`/apps/${params.bundleId}/versions`} className={buttonVariants({ variant: 'outline' })}>
            {words('versionHistory')}
          </Link>
        </div>
      </div>
    </HubChrome>
  )
}
