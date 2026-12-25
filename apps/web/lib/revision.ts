/**
 * Which version of the site a build is, for the pages the service worker keeps from its installation.
 *
 * Vercel names the commit of what it builds. Production is built in Actions, where the checkout has it. A build that has
 * neither is a version of its own: the pages are then fetched again rather than taken for current.
 *
 * The commit and not the deployment, on purpose. The daily deployment carries a new catalogue and the same site, and
 * naming it here would install a new worker every day.
 */
export function revisionOf(
  env: Readonly<Record<string, string | undefined>>,
  checkedOut: () => string | null | undefined
): string {
  return env['VERCEL_GIT_COMMIT_SHA']?.trim() || checkedOut()?.trim() || crypto.randomUUID()
}
