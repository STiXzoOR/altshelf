import type { Metadata } from 'next'
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server'
import { InternetAntenna02Icon, PlusSignCircleIcon } from '@hugeicons/core-free-icons'
import type { StoreId } from '@altshelf/constants/catalog'
import { homeOf } from '@altshelf/constants/stores'
import { Card } from '@altshelf/ui/components/card'
import { JsonLd } from '@/components/json-ld'
import { TrustBadge, type TrustLabels } from '@/components/storefront/trust-badge'
import { HubChrome } from '@/modules/hub/chrome'
import {
  GUIDE_CARD,
  GUIDE_MEASURE,
  GUIDE_STACK,
  GuideLink,
  GuideOpening,
  GuideSection,
  GuideStep,
  GuideSteps,
  type GuideStore,
  GuideStores,
  GuideTerm,
  GuideTitle
} from '@/modules/hub/guide'
import { breadcrumbs } from '@/modules/seo/structured-data'
import { Install } from '@/modules/shell/install'
import { StoreChoice } from '@/modules/shell/store-choice'
import { storeOf } from '@/modules/shell/store-cookie'
import { STORE_WORD_KEYS, storeOptions } from '@/modules/shell/store-options'
import { pageMetadata } from '@/modules/storefront/metadata'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/guide'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('guide')

  return pageMetadata({ title: t('title'), description: t('lede'), canonical: '/guide' })
}

/** The four levels, from who is known best to who is not known. */
const TRUSTS = [
  { trust: 'official', body: 'trustOfficialBody' },
  { trust: 'developer', body: 'trustDeveloperBody' },
  { trust: 'community', body: 'trustCommunityBody' },
  { trust: 'unverified', body: 'trustUnverifiedBody' }
] as const

/**
 * How installing works (redesign §5), for a reader who has never installed an app this way.
 *
 * It reads no catalogue: nothing on it depends on what a source publishes, and it has to be there when nothing else is.
 */
export default async function Guide(props: PageProps<'/[locale]/[store]/guide'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('guide')
  const words = await getTranslations('app')
  const settings = await getTranslations('settings')
  const source = await getTranslations('source')
  const about = await getTranslations('about')
  const status = await getTranslations('status')
  const format = await getFormatter()

  const stores: Readonly<Record<StoreId, Omit<GuideStore, 'option'>>> = {
    pal: { name: words('clientPal'), line: t('storePal'), home: homeOf('pal') },
    classic: { name: words('clientClassic'), line: t('storeClassic'), home: homeOf('classic') },
    sidestore: { name: words('clientSidestore'), line: t('storeSidestore'), home: homeOf('sidestore') },
    feather: { name: words('clientFeather'), line: t('storeFeather'), home: homeOf('feather') },
    livecontainer: { name: words('clientLivecontainer'), line: t('storeLivecontainer'), home: homeOf('livecontainer') }
  }
  const options = storeOptions({
    all: settings(STORE_WORD_KEYS.all),
    pal: settings(STORE_WORD_KEYS.pal),
    classic: settings(STORE_WORD_KEYS.classic),
    sidestore: settings(STORE_WORD_KEYS.sidestore),
    feather: settings(STORE_WORD_KEYS.feather),
    livecontainer: settings(STORE_WORD_KEYS.livecontainer)
  })
  const trustLabels: TrustLabels = {
    official: source('trustOfficial'),
    developer: source('trustDeveloper'),
    community: source('trustCommunity'),
    unverified: source('trustUnverified')
  }

  return (
    <HubChrome
      section='guide'
      hero={<GuideTitle title={t('title')} lede={t('lede')} back={{ href: '/', label: words('back') }} />}
    >
      <div className={GUIDE_STACK}>
        <GuideOpening>{t('opening')}</GuideOpening>

        <GuideSection title={t('stepsHeading')}>
          <GuideSteps label={t('stepsHeading')}>
            <GuideStep
              number={format.number(1)}
              title={t('stepPick')}
              body={t('stepPickBody')}
              className='md:col-span-2'
            >
              <GuideStores
                label={t('stepPick')}
                stores={options.flatMap((option) =>
                  option.value === 'all' ? [] : [{ option, ...stores[option.value] }]
                )}
              />
            </GuideStep>
            <GuideStep number={format.number(2)} title={t('stepAdd')} body={t('stepAddBody')} />
            <GuideStep number={format.number(3)} title={t('stepGet')} body={t('stepGetBody')} />
          </GuideSteps>
        </GuideSection>

        <GuideSection title={t('sourceHeading')} className={GUIDE_MEASURE}>
          <p>{t('sourceBody')}</p>
        </GuideSection>

        <GuideSection title={t('trustHeading')} className={GUIDE_MEASURE}>
          <p className='text-muted-foreground'>{t('trustLede')}</p>
          <Card className={GUIDE_CARD}>
            {TRUSTS.map((level) => (
              <GuideTerm key={level.trust} term={<TrustBadge trust={level.trust} labels={trustLabels} />}>
                {t(level.body)}
              </GuideTerm>
            ))}
          </Card>
        </GuideSection>

        <GuideSection title={t('storeHeading')} className={GUIDE_MEASURE}>
          <p>{t('storeBody')}</p>
          <div className='max-w-100'>
            <StoreChoice tone='plain' known={storeOf(params.store)} />
          </div>
        </GuideSection>

        <Install className={GUIDE_MEASURE} />

        <GuideSection title={t('missingHeading')} className={GUIDE_MEASURE}>
          <p>{t('missingBody')}</p>
          <GuideLink href='/status' icon={InternetAntenna02Icon} label={status('title')} />
          <GuideLink href='/sources?submit=true' icon={PlusSignCircleIcon} label={about('submitLink')} />
        </GuideSection>
      </div>
      <JsonLd data={[breadcrumbs(params.locale, [{ name: t('title'), path: '/guide' }])]} />
    </HubChrome>
  )
}
