import { OG_SIZE } from '@/modules/hub/og-address'
import { renderOgCard } from '@/modules/hub/og-image'
import { searchCard } from '@/modules/hub/og-subjects'

export const size = OG_SIZE
export const contentType = 'image/png'

interface ImageProps {
  params: Promise<{ locale: string }>
}

/** The card behind a link to Search. */
export default async function Image(props: ImageProps) {
  const params = await props.params

  return renderOgCard(await searchCard(params.locale))
}
