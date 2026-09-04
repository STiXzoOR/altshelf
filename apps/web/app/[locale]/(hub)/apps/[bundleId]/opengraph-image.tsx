import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { hub } from '@/data/hub'
import { OG_SIZE, ogCard } from '@/modules/hub/og-card'
import { renderOgImage } from '@/modules/hub/og-image'

export const size = OG_SIZE
export const contentType = 'image/png'

/** One app's card: its name, and how many sources carry it — which is the fact only the hub knows. */
interface ImageProps {
  params: Promise<{ locale: string; bundleId: string }>
}

export default async function Image(props: ImageProps) {
  const params = await props.params
  setRequestLocale(params.locale)

  const app = await hub().canonicalApp(decodeURIComponent(params.bundleId))
  if (app === null) {
    notFound()
  }
  const t = await getTranslations('app')

  return renderOgImage(
    ogCard({
      title: app.listing.app.name,
      subtitle: t('ogCarriers', { count: app.carriers.length }),
      ...(app.tint === undefined ? {} : { tint: app.tint })
    })
  )
}
