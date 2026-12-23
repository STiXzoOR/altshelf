import { setRequestLocale } from 'next-intl/server'
import { hub } from '@/data/hub'
import { storeOf } from '@/modules/shell/store-cookie'

export const dynamicParams = true
export const revalidate = false

export function generateStaticParams() {
  return [
    { locale: 'en-GB', store: 'all' },
    { locale: 'en-GB', store: 'pal' }
  ]
}

interface SpikeParams {
  locale: string
  store: string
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
      <p>{`SPIKE kind=p store=${store} locale=${params.locale} total=${directory.total} at=${new Date().toISOString()}`}</p>
      {directory.sources.map((source) => (
        <p key={source.slug}>{source.name}</p>
      ))}
    </main>
  )
}
