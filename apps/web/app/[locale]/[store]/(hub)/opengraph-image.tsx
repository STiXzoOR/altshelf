import { getTranslations, setRequestLocale } from 'next-intl/server'
import { OG_SIZE, ogCard } from '@/modules/hub/og-card'
import { renderOgImage } from '@/modules/hub/og-image'

/**
 * The card behind a link to the hub itself.
 *
 * Beside the page rather than in one shared route, because Next looks for it here and the segment's own params —
 * including `[locale]` — are handed to it. §18.5's "per locale" therefore costs nothing extra.
 */
export const size = OG_SIZE
export const contentType = 'image/png'

interface ImageProps {
  params: Promise<{ locale: string }>
}

export default async function Image(props: ImageProps) {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return renderOgImage(ogCard({ title: 'AltShelf', subtitle: t('ogSubtitle') }))
}
