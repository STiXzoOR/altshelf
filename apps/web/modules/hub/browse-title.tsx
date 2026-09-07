import { getTranslations } from 'next-intl/server'
import { PageTitle } from '@/components/storefront/page-title'

interface BrowseTitleProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * The Apps page's title: "Apps" with nothing asked for, and "Results for “…”" over a search, as `apps.apple.com`
 * names its search page (spec §20.8).
 *
 * Its own component under `<Suspense>`, with the plain title as the fallback, so the shell stays static (§7.2) and
 * the word arrives with the results. It reads the address itself rather than through the island's parsers: one
 * key, and a cache that would be filled twice in the same request otherwise.
 */
export async function BrowseTitle(props: BrowseTitleProps) {
  const t = await getTranslations('hub')
  const raw = (await props.searchParams).q
  const query = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? ''

  return <PageTitle title={query === '' ? t('browseTitle') : t('resultsFor', { query })} />
}
