import { notFound } from 'next/navigation'
import { OG_SIZE } from '@/modules/hub/og-address'
import { renderOgCard } from '@/modules/hub/og-image'
import { categoryCard } from '@/modules/hub/og-subjects'

export const size = OG_SIZE
export const contentType = 'image/png'

interface ImageProps {
  params: Promise<{ locale: string; category: string }>
}

/** The card behind a link to one category. */
export default async function Image(props: ImageProps) {
  const params = await props.params
  const card = await categoryCard(params.locale, params.category)
  if (card === null) {
    notFound()
  }

  return renderOgCard(card)
}
