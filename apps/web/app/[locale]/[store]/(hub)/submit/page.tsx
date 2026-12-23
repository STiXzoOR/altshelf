import { setRequestLocale } from 'next-intl/server'
import { redirect } from '@/i18n/navigation'

/**
 * Submitting a source is a dialog on the directory (spec §20.8, 2026-09-07). The address stays, because a link to
 * it may be anywhere — the About page, a README, a bookmark — and lands where the form now is.
 */
export default async function Submit(props: PageProps<'/[locale]/[store]/submit'>) {
  const params = await props.params
  setRequestLocale(params.locale)

  redirect({ href: '/sources?submit=true', locale: params.locale })
}
