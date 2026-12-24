import { OG_SIZE } from '@/modules/hub/og-address'
import { renderCard } from '@/modules/hub/og-image'
import { appCard } from '@/modules/hub/og-subjects'

export const size = OG_SIZE
export const contentType = 'image/png'

interface ImageProps {
  params: Promise<{ locale: string; bundleId: string }>
}

/** The card behind a link to an app’s version history. */
export default async function Image(props: ImageProps) {
  const params = await props.params

  return renderCard(params.locale, (locale) => appCard(locale, decodeURIComponent(params.bundleId), 'versions'))
}
