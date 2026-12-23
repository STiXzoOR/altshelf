import { setRequestLocale } from 'next-intl/server'
import { hub } from '@/data/hub'
import { storeOf } from '@/modules/shell/store-cookie'

interface SpikeParams {
  locale: string
  store: string
}

interface SpikeQuery {
  q?: string
}

interface SpikeProps {
  params: Promise<SpikeParams>
  searchParams: Promise<SpikeQuery>
}

export default async function Spike(props: SpikeProps) {
  const params = await props.params
  setRequestLocale(params.locale)
  const store = storeOf(params.store)
  const query = (await props.searchParams).q ?? ''
  const directory = await hub().directory({ page: 1 }, store)
  return (
    <main>
      <p>{`SPIKE kind=b store=${store} locale=${params.locale} q=${query} total=${directory.total} at=${new Date().toISOString()}`}</p>
      {directory.sources.map((source) => (
        <p key={source.slug}>{source.name}</p>
      ))}
    </main>
  )
}
