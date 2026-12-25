import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { InformationCircleIcon, InternetAntenna02Icon, PlusSignCircleIcon } from '@hugeicons/core-free-icons'
import { Badge } from '@altshelf/ui/components/badge'
import { Card } from '@altshelf/ui/components/card'
import { JsonLd } from '@/components/json-ld'
import { TrustBadge } from '@/components/storefront/trust-badge'
import { DIRECTORY_PAGE_SIZE } from '@/data/hub-types'
import { ApiReference } from '@/modules/hub/api-reference'
import { HubChrome } from '@/modules/hub/chrome'
import { CONTACT_ADDRESS } from '@/modules/hub/contact'
import {
  GUIDE_CARD,
  GUIDE_MEASURE,
  GUIDE_STACK,
  GuideLink,
  GuideOpening,
  GuideSection,
  GuideTerm,
  GuideTitle
} from '@/modules/hub/guide'
import { breadcrumbs } from '@/modules/seo/structured-data'
import { labelWordsOf } from '@/modules/shell/labels'
import { pageMetadata } from '@/modules/storefront/metadata'
import { trustLabelsOf } from '@/modules/storefront/trust-words'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/about'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('about')

  return pageMetadata({ title: t('title'), description: t('lede'), canonical: '/about' })
}

/**
 * What AltShelf is, what the labels mean, and how to get something removed, on the guide's layout (redesign §5).
 *
 * §9 fixes the contents: the policy, the trust levels, the flags, the takedown process and the contact address
 * from `SECURITY.md`. `#api` is the anchor the API documentation links to, and its fields come from the response
 * schemas, so the documentation cannot describe a field the API does not return.
 */
export default async function About(props: PageProps<'/[locale]/[store]/about'>) {
  const params = await props.params
  setRequestLocale(params.locale)

  const t = await getTranslations('about')
  const words = await getTranslations('app')
  const hub = await getTranslations('hub')
  const guide = await getTranslations('guide')
  const status = await getTranslations('status')
  const trustLabels = trustLabelsOf(await getTranslations('source'))
  const labels = labelWordsOf(await getTranslations('labels'))

  return (
    <HubChrome hero={<GuideTitle title={t('title')} lede={t('lede')} back={{ href: '/', label: words('back') }} />}>
      <div className={GUIDE_STACK}>
        <GuideOpening>{hub('ogSubtitle')}</GuideOpening>

        <GuideSection title={t('hostingHeading')} className={GUIDE_MEASURE}>
          <p>{t('hosting')}</p>
          <p className='text-muted-foreground'>{t('affiliation')}</p>
          <GuideLink href='/guide' icon={InformationCircleIcon} label={guide('title')} />
          <GuideLink href='/status' icon={InternetAntenna02Icon} label={status('title')} />
        </GuideSection>

        <GuideSection title={t('trustHeading')} className={GUIDE_MEASURE}>
          <p className='text-muted-foreground'>{t('trustLede')}</p>
          <Card className={GUIDE_CARD}>
            <GuideTerm term={<TrustBadge trust='official' labels={trustLabels} />}>{t('trustOfficialBody')}</GuideTerm>
            <GuideTerm term={<TrustBadge trust='developer' labels={trustLabels} />}>
              {t('trustDeveloperBody')}
            </GuideTerm>
            <GuideTerm term={<TrustBadge trust='community' labels={trustLabels} />}>
              {t('trustCommunityBody')}
            </GuideTerm>
            <GuideTerm term={<TrustBadge trust='unverified' labels={trustLabels} />}>
              {t('trustUnverifiedBody')}
            </GuideTerm>
          </Card>
        </GuideSection>

        <GuideSection title={t('flagsHeading')} className={GUIDE_MEASURE}>
          <p className='text-muted-foreground'>{t('flagsLede')}</p>
          <Card className={GUIDE_CARD}>
            <GuideTerm term={<Badge variant='warning'>{labels.mature}</Badge>}>{t('flagNsfwBody')}</GuideTerm>
            <GuideTerm term={<Badge variant='warning'>{labels.tweaked}</Badge>}>{t('flagTweakedBody')}</GuideTerm>
            <GuideTerm term={<Badge variant='warning'>{labels.jailbreak}</Badge>}>{t('flagJailbreakBody')}</GuideTerm>
          </Card>
        </GuideSection>

        <GuideSection title={t('submitHeading')} className={GUIDE_MEASURE}>
          <p>{t('submitBody')}</p>
          <GuideLink href='/sources?submit=true' icon={PlusSignCircleIcon} label={t('submitLink')} />
        </GuideSection>

        <GuideSection title={t('takedownHeading')} className={GUIDE_MEASURE}>
          <p>{t('takedownBody')}</p>
        </GuideSection>

        <GuideSection title={t('contactHeading')} className={GUIDE_MEASURE}>
          <p>{t('contactBody')}</p>
          <a
            href={`mailto:${CONTACT_ADDRESS}`}
            className='-my-3 inline-flex min-h-11 items-center self-start rounded-xs font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring'
          >
            {CONTACT_ADDRESS}
          </a>
        </GuideSection>

        <GuideSection id='api' title={t('apiHeading')} className={GUIDE_MEASURE}>
          <p className='text-muted-foreground'>{t('apiLede')}</p>
          <Card className={GUIDE_CARD}>
            <div className='p-5'>
              <ApiReference
                descriptions={{
                  sources: t('apiSources', { count: DIRECTORY_PAGE_SIZE }),
                  source: t('apiSource'),
                  app: t('apiApp'),
                  search: t('apiSearch')
                }}
                fieldsLabel={t('apiFields')}
              />
            </div>
          </Card>
          <p className='text-muted-foreground'>{t('apiNoKey')}</p>
        </GuideSection>
      </div>
      <JsonLd data={[breadcrumbs(params.locale, [{ name: t('title'), path: '/about' }])]} />
    </HubChrome>
  )
}
