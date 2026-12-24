import { notFound } from 'next/navigation'
import { OG_SIZE } from '@/modules/hub/og-address'
import { renderOgCard } from '@/modules/hub/og-image'
import { appCard } from '@/modules/hub/og-subjects'

export const size = OG_SIZE
export const contentType = 'image/png'

interface ImageProps {
  params: Promise<{ locale: string; bundleId: string }>
}

/** The card behind a link to an app’s version history. */
export default async function Image(props: ImageProps) {
  const params = await props.params
  const card = await appCard(params.locale, decodeURIComponent(params.bundleId), 'versions')
  if (card === null) {
    notFound()
  }

  return renderOgCard(card)
}
