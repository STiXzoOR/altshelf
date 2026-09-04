import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { repository } from '@/data/repository'
import { OG_SIZE, ogCard } from '@/modules/hub/og-card'
import { renderOgImage } from '@/modules/hub/og-image'

export const size = OG_SIZE
export const contentType = 'image/png'

/** One source's card: its name, how many apps it carries, and its own colour where the feed declared one. */
interface ImageProps {
  params: Promise<{ locale: string; slug: string }>
}

export default async function Image(props: ImageProps) {
  const params = await props.params
  setRequestLocale(params.locale)

  const source = await repository().source(params.slug)
  if (source === null) {
    notFound()
  }
  const t = await getTranslations('source')

  return renderOgImage(
    ogCard({
      title: source.name,
      subtitle: t('appCount', { count: source.appCount }),
      ...(source.tint === undefined ? {} : { tint: source.tint })
    })
  )
}
