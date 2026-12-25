import type { Metadata } from 'next'
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server'
import { JsonLd } from '@/components/json-ld'
import { SectionHeader } from '@/components/storefront/section-header'
import { hub } from '@/data/hub'
import { HubChrome } from '@/modules/hub/chrome'
import { GUIDE_MEASURE, GUIDE_STACK, GuideSection, GuideTitle } from '@/modules/hub/guide'
import { HealthFigures, HealthTable, type LastRead } from '@/modules/hub/health'
import type { HealthReason } from '@/modules/hub/health-reasons'
import { breadcrumbs } from '@/modules/seo/structured-data'
import { pageMetadata } from '@/modules/storefront/metadata'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/status'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('status')

  return pageMetadata({ title: t('title'), description: t('lede'), canonical: '/status' })
}

/** One sentence for each reason, in the `status` namespace. */
const REASON_KEYS = {
  slow: 'reasonSlow',
  gone: 'reasonGone',
  refused: 'reasonRefused',
  server: 'reasonServer',
  unreadable: 'reasonUnreadable',
  unknown: 'reasonUnknown'
} as const satisfies Readonly<Record<HealthReason, string>>

/**
 * Source health (redesign §5): which sources could not be read, in plain words.
 *
 * It names other people's work in public, so it says what was seen and no more: not whose fault it is, and nothing the
 * indexer wrote down for itself. Every date is a date, because the page is kept until the next deployment.
 */
export default async function Status(props: PageProps<'/[locale]/[store]/status'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('status')
  const words = await getTranslations('app')
  const hubWords = await getTranslations('hub')
  const format = await getFormatter()
  const health = await hub().health()

  const lastRead = (at: string): LastRead => {
    const date = format.dateTime(new Date(at), 'short')

    return { at, date, sentence: t('lastReadOn', { date }) }
  }

  return (
    <HubChrome
      section='sources'
      hero={<GuideTitle title={t('title')} lede={t('lede')} back={{ href: '/sources', label: words('back') }} />}
    >
      <div className={GUIDE_STACK}>
        <div className='flex flex-col gap-4'>
          <p className='text-callout text-muted-foreground'>
            {health.checkedAt === null ? (
              t('neverChecked')
            ) : (
              <time dateTime={health.checkedAt}>
                {t('checked', {
                  when: format.dateTime(new Date(health.checkedAt), { dateStyle: 'long', timeStyle: 'short' })
                })}
              </time>
            )}
          </p>
          <HealthFigures
            figures={[
              { label: t('sources'), value: format.number(health.total), sub: t('sourcesSub') },
              { label: t('working'), value: format.number(health.working), sub: t('workingSub') },
              { label: t('failing'), value: format.number(health.failing.length), sub: t('failingSub') }
            ]}
          />
        </div>

        {health.checkedAt === null ? null : health.failing.length === 0 ? (
          // A source no run has asked yet is not listed, and was not read either.
          <SectionHeader title={health.working === health.total ? t('allWorking') : t('noneFailed')} />
        ) : (
          <GuideSection title={t('failing')}>
            <p className={GUIDE_MEASURE}>{t('failingBody')}</p>
            <HealthTable
              label={t('failing')}
              heads={[t('source'), t('happened'), t('lastRead')]}
              neverRead={t('neverRead')}
              rows={health.failing.map((entry) => ({
                href: `/sources/${entry.source.slug}`,
                name: entry.source.name,
                reason: t(REASON_KEYS[entry.reason]),
                lastRead: entry.since === null ? null : lastRead(entry.since)
              }))}
            />
          </GuideSection>
        )}
      </div>
      <JsonLd
        data={[
          breadcrumbs(params.locale, [
            { name: hubWords('sources'), path: '/sources' },
            { name: t('title'), path: '/status' }
          ])
        ]}
      />
    </HubChrome>
  )
}
