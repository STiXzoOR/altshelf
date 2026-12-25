import { OG_SIZE } from '@/modules/hub/og-address'
import { renderCard } from '@/modules/hub/og-image'
import { storyCard } from '@/modules/hub/og-subjects'

export const size = OG_SIZE
export const contentType = 'image/png'

interface ImageProps {
  params: Promise<{ locale: string; slug: string; id: string }>
}

/** The card behind a link to one item of the news. */
export default async function Image(props: ImageProps) {
  const params = await props.params

  return renderCard(params.locale, (locale) => storyCard(locale, params.slug, decodeURIComponent(params.id)))
}
