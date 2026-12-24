import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

export const metadata: Metadata = { robots: { index: false } }

/**
 * Every address no page has, as next-intl's setup for a `[locale]` segment has it: an unknown address matches no route by
 * itself, and Next would then answer without a language, outside the site.
 */
export default async function Unknown(props: PageProps<'/[locale]/[store]/[...rest]'>) {
  const params = await props.params
  setRequestLocale(params.locale)

  notFound()
}
