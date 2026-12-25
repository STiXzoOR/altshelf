import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { JsonLd } from '@/components/json-ld'
import { hub } from '@/data/hub'
import { HubChrome } from '@/modules/hub/chrome'
import { isSameStory, storyHref } from '@/modules/hub/news-view'
import { Story } from '@/modules/hub/story'
import { breadcrumbs } from '@/modules/seo/structured-data'
import { storeOf } from '@/modules/shell/store-cookie'
import { pageMetadata } from '@/modules/storefront/metadata'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

/** How many other items the page offers. One more is read, because this one may be among the newest. */
const MORE = 4

/** An identifier is whatever a feed wrote, and Next hands the path over as it was escaped. */
const idOf = (raw: string): string => decodeURIComponent(raw)

export async function generateMetadata(props: PageProps<'/[locale]/[store]/news/[slug]/[id]'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const item = await hub().story(params.slug, idOf(params.id), storeOf(params.store))
  if (item === null) {
    return {}
  }
  const [t, now] = await Promise.all([getTranslations('hub'), hub().instant()])
  // A pinned story's day is still to come, and says nothing of when it was written.
  const isPinned = item.date !== undefined && now !== null && new Date(item.date) > now

  return pageMetadata({
    title: item.title,
    description: item.caption ?? t('featureEyebrow', { source: item.sourceName }),
    // Mirrors repeat a story, and it has one address: where the source News credits has it.
    canonical: storyHref(item.original.slug, item.original.id),
    article: { published: isPinned ? undefined : item.date },
    isMature: item.sensitive === true
  })
}

/** One item of the news on a page of its own, which every card of it leads to. */
export default async function StoryPage(props: PageProps<'/[locale]/[store]/news/[slug]/[id]'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const store = storeOf(params.store)
  const item = await hub().story(params.slug, idOf(params.id), store)
  if (item === null) {
    notFound()
  }
  const t = await getTranslations('hub')
  const [newest, now] = await Promise.all([hub().news(MORE + 1, store), hub().instant()])
  const more = newest.filter((other) => !isSameStory(other, item)).slice(0, MORE)

  return (
    <HubChrome section='today'>
      <Story item={item} more={more} now={now} />
      <JsonLd
        data={[
          breadcrumbs(params.locale, [
            { name: t('news'), path: '/news' },
            { name: item.title, path: storyHref(item.original.slug, item.original.id) }
          ])
        ]}
      />
    </HubChrome>
  )
}
