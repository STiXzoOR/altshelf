import { OG_SIZE } from '@/modules/hub/og-address'
import { renderCard } from '@/modules/hub/og-image'
import { sourcesCard } from '@/modules/hub/og-subjects'

export const size = OG_SIZE
export const contentType = 'image/png'

interface ImageProps {
  params: Promise<{ locale: string }>
}

/** The card behind a link to the directory of sources. */
export default async function Image(props: ImageProps) {
  const params = await props.params

  return renderCard(params.locale, sourcesCard)
}
