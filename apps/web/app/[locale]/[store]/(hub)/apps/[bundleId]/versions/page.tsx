import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { cn } from '@altshelf/ui/lib/utils'
import { JsonLd } from '@/components/json-ld'
import { GetButton } from '@/components/storefront/get-flow'
import { Lockup } from '@/components/storefront/lockup'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { hub } from '@/data/hub'
import { canonicalTarget } from '@/modules/hub/canonical-target'
import { HubChrome } from '@/modules/hub/chrome'
import { breadcrumbs } from '@/modules/seo/structured-data'
import { appTrail } from '@/modules/seo/trails'
import { labelWordsOf } from '@/modules/shell/labels'
import { appTab } from '@/modules/shell/tabs'
import { pageMetadata } from '@/modules/storefront/metadata'
import { VersionList } from '@/modules/storefront/version-list'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

/** The bundle id is a path segment written by a stranger, so it arrives encoded and is decoded once, here. */
const idOf = (raw: string): string => decodeURIComponent(raw)

export async function generateMetadata(
  props: PageProps<'/[locale]/[store]/apps/[bundleId]/versions'>
): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)

  const app = await hub().canonicalApp(idOf(params.bundleId))
  if (app === null) {
    return {}
  }
  const t = await getTranslations('source')
  // Whose versions these are, as the page itself has it.
  const source = (app.carriers.find((carrier) => carrier.canonical) ?? app.carriers[0])?.source

  return pageMetadata({
    title: t('metaVersionsTitle', { app: app.listing.app.name }),
    description: t('metaVersions', { app: app.listing.app.name, name: source?.name ?? '' }),
    canonical: `/apps/${encodeURIComponent(app.listing.app.bundleId)}/versions`,
    isMature: app.listing.app.sensitive
  })
}

/**
 * Every version of one app, as the canonical source published it (§19.7).
 *
 * One source's history rather than all of them: two sources offering the same app offer two different builds, and
 * interleaving them into one list would read as one history that never existed. The app sits under the title as
 * the lockup it is everywhere else, and the lockup is the way back.
 */
export default async function VersionsPage(props: PageProps<'/[locale]/[store]/apps/[bundleId]/versions'>) {
  const params = await props.params
  setRequestLocale(params.locale)

  const bundleId = idOf(params.bundleId)
  const catalogue = hub()
  const [app, versions] = await Promise.all([catalogue.canonicalApp(bundleId), catalogue.versions(bundleId)])
  if (app === null) {
    notFound()
  }

  const t = await getTranslations('source')
  const labels = await getTranslations('labels')
  const back = await getTranslations('app')
  const notices = await getTranslations('notices')
  const href = `/apps/${params.bundleId}`

  return (
    <HubChrome
      section={appTab(app)}
      hero={
        <div className={cn('mx-auto flex max-w-(--measure) flex-col gap-4', PAGE_TITLE_INSET)}>
          <PageTitle title={t('versionHistory')} back={{ href, label: back('back') }} />
          <Lockup
            size={64}
            listing={app.listing}
            action={<GetButton target={canonicalTarget(app)} label={t('get')} />}
            labelWords={labelWordsOf(labels)}
            href={href}
            revealLabel={notices('reveal')}
            className='lg:max-w-md'
          />
        </div>
      }
    >
      <div className='mx-auto flex max-w-(--measure) flex-col gap-6 px-(--gutter) py-6 lg:pt-4 lg:pb-8'>
        <VersionList versions={versions} />
      </div>
      <JsonLd
        data={[
          breadcrumbs(params.locale, [
            ...(await appTrail(app, href)),
            { name: t('versionHistory'), path: `${href}/versions` }
          ])
        ]}
      />
    </HubChrome>
  )
}
