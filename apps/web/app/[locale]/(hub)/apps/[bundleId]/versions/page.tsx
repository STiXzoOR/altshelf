import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { SectionHeader } from '@/components/storefront/section-header'
import { hub } from '@/data/hub'
import { HubChrome } from '@/modules/hub/chrome'
import { pageMetadata } from '@/modules/storefront/metadata'
import { VersionList } from '@/modules/storefront/version-list'

/** The bundle id is a path segment written by a stranger, so it arrives encoded and is decoded once, here. */
const idOf = (raw: string): string => decodeURIComponent(raw)

export async function generateMetadata(props: PageProps<'/[locale]/apps/[bundleId]/versions'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)

  const app = await hub().canonicalApp(idOf(params.bundleId))
  if (app === null) {
    return {}
  }
  const t = await getTranslations('source')

  return pageMetadata({
    title: t('metaVersionsTitle', { app: app.listing.app.name }),
    description: t('metaVersions', { app: app.listing.app.name, name: app.carriers[0]?.source.name ?? '' }),
    canonical: `/apps/${params.bundleId}/versions`
  })
}

/**
 * Every version of one app, as the canonical source published it.
 *
 * One source's history rather than all of them: two sources offering the same app offer two different builds, and
 * interleaving them into one list would read as one history that never existed.
 */
export default async function VersionsPage(props: PageProps<'/[locale]/apps/[bundleId]/versions'>) {
  const params = await props.params
  setRequestLocale(params.locale)

  const bundleId = idOf(params.bundleId)
  const catalogue = hub()
  const [app, versions] = await Promise.all([catalogue.canonicalApp(bundleId), catalogue.versions(bundleId)])
  if (app === null) {
    notFound()
  }

  const t = await getTranslations('source')

  return (
    <HubChrome section='apps'>
      <div className='mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 lg:px-10 lg:py-10'>
        <header>
          <SectionHeader title={t('versionHistory')} level={1} />
          <p className='text-muted-foreground'>{app.listing.app.name}</p>
        </header>

        <VersionList versions={versions} />
      </div>
    </HubChrome>
  )
}
