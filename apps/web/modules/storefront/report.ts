/**
 * Where a reader reports a source.
 *
 * Spec §9: the `report.yml` issue form with the source's address and id prefilled, so the person reporting does
 * not have to describe which source they mean. GitHub falls back to the template chooser if the form is renamed,
 * so a stale name here degrades rather than 404s.
 */
export const REPOSITORY = 'https://github.com/STiXzoOR/altshelf'

export function reportHref(slug: string, feedUrl: string): string {
  const url = new URL(`${REPOSITORY}/issues/new`)
  url.searchParams.set('template', 'report.yml')
  url.searchParams.set('title', `Report: ${slug}`)
  url.searchParams.set('source', slug)
  url.searchParams.set('feed', feedUrl)
  return url.href
}
