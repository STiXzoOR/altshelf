import { setRequestLocale } from 'next-intl/server'
import { hub } from '@/data/hub'
import { storeOf } from '@/modules/shell/store-cookie'

export const dynamic = 'force-static'
export const revalidate = false

interface SpikeParams {
  locale: string
  store: string
  slug: string
}

interface SpikeProps {
  params: Promise<SpikeParams>
}

export default async function Spike(props: SpikeProps) {
  const params = await props.params
  setRequestLocale(params.locale)
  const store = storeOf(params.store)
  const directory = await hub().directory({ page: 1 }, store)
  return (
    <main>
      <p>{`SPIKE kind=a store=${store} locale=${params.locale} slug=${params.slug} total=${directory.total} at=${new Date().toISOString()}`}</p>
      {directory.sources.map((source) => (
        <p key={source.slug}>{source.name}</p>
      ))}
    </main>
  )
}
