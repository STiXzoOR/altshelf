import { OG_SIZE } from '@/modules/hub/og-address'
import { renderCard } from '@/modules/hub/og-image'
import { sourceNewsCard } from '@/modules/hub/og-subjects'

export const size = OG_SIZE
export const contentType = 'image/png'

interface ImageProps {
  params: Promise<{ locale: string; slug: string }>
}

/** The card behind a link to a source’s news. */
export default async function Image(props: ImageProps) {
  const params = await props.params

  return renderCard(params.locale, (locale) => sourceNewsCard(locale, params.slug))
}
