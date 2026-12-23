import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { IntentLink } from '@/components/storefront/intent-link'
import { PageTitle } from '@/components/storefront/page-title'
import { SectionHeader } from '@/components/storefront/section-header'
import { ApiReference } from '@/modules/hub/api-reference'
import { HubChrome } from '@/modules/hub/chrome'
import { CONTACT_ADDRESS } from '@/modules/hub/contact'
import { pageMetadata } from '@/modules/storefront/metadata'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/about'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('about')

  return pageMetadata({ title: t('title'), description: t('lede'), canonical: '/about' })
}

/** One term and what it means. Every entry on this page is one of these, so they are one shape. */
interface TermProps {
  term: string
  body: string
}

function Term(props: TermProps) {
  return (
    <div data-slot='about-term'>
      <h3 className='text-base font-semibold'>{props.term}</h3>
      <p className='text-muted-foreground'>{props.body}</p>
    </div>
  )
}

/**
 * What AltShelf is, what the labels mean, and how to get something removed.
 *
 * §9 fixes the contents: the policy, the trust levels, the flags, the takedown process and the contact address
 * from `SECURITY.md`. `#api` is the anchor the API documentation links to; Phase F fills it from the response
 * schemas, so the documentation cannot describe a field the API does not return.
 */
export default async function About(props: PageProps<'/[locale]/[store]/about'>) {
  const params = await props.params
  setRequestLocale(params.locale)

  const t = await getTranslations('about')

  return (
    <HubChrome>
      <div className='mx-auto flex max-w-3xl flex-col gap-10 px-6.25 py-6 lg:px-10 lg:py-10'>
        <PageTitle title={t('title')} lede={t('lede')} />

        <section className='flex flex-col gap-3'>
          <SectionHeader title={t('hostingHeading')} level={2} />
          <p>{t('hosting')}</p>
          <p className='text-muted-foreground'>{t('affiliation')}</p>
        </section>

        <section className='flex flex-col gap-3'>
          <SectionHeader title={t('trustHeading')} level={2} />
          <p className='text-muted-foreground'>{t('trustLede')}</p>
          <Term term={t('trustOfficial')} body={t('trustOfficialBody')} />
          <Term term={t('trustDeveloper')} body={t('trustDeveloperBody')} />
          <Term term={t('trustCommunity')} body={t('trustCommunityBody')} />
          <Term term={t('trustUnverified')} body={t('trustUnverifiedBody')} />
        </section>

        <section className='flex flex-col gap-3'>
          <SectionHeader title={t('flagsHeading')} level={2} />
          <p className='text-muted-foreground'>{t('flagsLede')}</p>
          <Term term={t('flagNsfw')} body={t('flagNsfwBody')} />
          <Term term={t('flagTweaked')} body={t('flagTweakedBody')} />
          <Term term={t('flagJailbreak')} body={t('flagJailbreakBody')} />
        </section>

        <section className='flex flex-col gap-3'>
          <SectionHeader title={t('submitHeading')} level={2} />
          <p>{t('submitBody')}</p>
          <IntentLink href='/sources?submit=true' className='self-start font-medium text-primary hover:underline'>
            {t('submitLink')}
          </IntentLink>
        </section>

        <section className='flex flex-col gap-3'>
          <SectionHeader title={t('takedownHeading')} level={2} />
          <p>{t('takedownBody')}</p>
        </section>

        <section className='flex flex-col gap-3'>
          <SectionHeader title={t('contactHeading')} level={2} />
          <p>{t('contactBody')}</p>
          <a href={`mailto:${CONTACT_ADDRESS}`} className='self-start font-medium text-primary hover:underline'>
            {CONTACT_ADDRESS}
          </a>
        </section>

        <section id='api' className='flex flex-col gap-4'>
          <SectionHeader title={t('apiHeading')} level={2} />
          <p className='text-muted-foreground'>{t('apiLede')}</p>
          <ApiReference
            descriptions={{
              sources: t('apiSources'),
              source: t('apiSource'),
              app: t('apiApp'),
              search: t('apiSearch')
            }}
            fieldsLabel={t('apiFields')}
          />
          <p className='text-sm text-muted-foreground'>{t('apiNoKey')}</p>
        </section>
      </div>
    </HubChrome>
  )
}
