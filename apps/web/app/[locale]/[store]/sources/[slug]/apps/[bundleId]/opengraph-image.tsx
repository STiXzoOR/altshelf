import { notFound } from 'next/navigation'
import { OG_SIZE } from '@/modules/hub/og-address'
import { renderOgCard } from '@/modules/hub/og-image'
import { sourceAppCard } from '@/modules/hub/og-subjects'

export const size = OG_SIZE
export const contentType = 'image/png'

interface ImageProps {
  params: Promise<{ locale: string; slug: string; bundleId: string }>
}

/** The card behind a link to an app as one source offers it. */
export default async function Image(props: ImageProps) {
  const params = await props.params
  const card = await sourceAppCard(params.locale, params.slug, decodeURIComponent(params.bundleId))
  if (card === null) {
    notFound()
  }

  return renderOgCard(card)
}
