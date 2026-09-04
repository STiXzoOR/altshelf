import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SectionHeader } from '@/components/storefront/section-header'
import { repository } from '@/data/repository'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import { NAV } from '@/modules/storefront/copy'
import { pageMetadata } from '@/modules/storefront/metadata'
import { NewsList } from '@/modules/storefront/news-list'

export async function generateMetadata(props: PageProps<'/[locale]/sources/[slug]/news'>): Promise<Metadata> {
  const params = await props.params
  const source = await repository().source(params.slug)
  if (source === null) {
    return {}
  }

  return pageMetadata({
    title: NAV.news,
    description: `Announcements from ${source.name}.`,
    canonical: `/sources/${source.slug}/news`
  })
}

export default async function NewsPage(props: PageProps<'/[locale]/sources/[slug]/news'>) {
  const params = await props.params
  const catalog = repository()
  const source = await catalog.source(params.slug)
  if (source === null) {
    notFound()
  }

  const items = await catalog.news(source.slug)

  return (
    <StorefrontChrome
      slug={source.slug}
      sourceName={source.name}
      appCount={source.appCount}
      section='news'
      navTitle={NAV.news}
      backHref={`/sources/${source.slug}`}
      hero={
        <div className='mx-auto max-w-7xl px-4 pt-4 lg:px-10 lg:pt-10'>
          <SectionHeader title={NAV.news} level={1} />
        </div>
      }
    >
      <div className='mx-auto max-w-7xl px-4 pb-12 lg:px-10'>
        <NewsList items={items} />
      </div>
    </StorefrontChrome>
  )
}
