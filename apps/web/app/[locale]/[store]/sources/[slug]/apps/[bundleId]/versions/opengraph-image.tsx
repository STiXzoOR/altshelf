import { OG_SIZE } from '@/modules/hub/og-address'
import { renderCard } from '@/modules/hub/og-image'
import { sourceAppCard } from '@/modules/hub/og-subjects'

export const size = OG_SIZE
export const contentType = 'image/png'

interface ImageProps {
  params: Promise<{ locale: string; slug: string; bundleId: string }>
}

/** The card behind a link to the version history of one source’s copy. */
export default async function Image(props: ImageProps) {
  const params = await props.params

  return renderCard(params.locale, (locale) =>
    sourceAppCard(locale, params.slug, decodeURIComponent(params.bundleId), 'versions')
  )
}
