/**
 * Whether the site answers its own router (ADR 0048).
 *
 * A tap inside the site asks for the page's update, and a tab for it ahead of the tap. Vercel routes both by rules that
 * `next start` does not have, so only a deployment can show that they arrive. When one does not, the browser loads the
 * whole document in its place: the site works, and every tap takes a second. On 2026-12-25 that went live unseen.
 */
export interface RouterRequest {
  path: string
  /** Asked for before a tap: the page's outline alone. */
  isPrefetch: boolean
}

export interface RouterAnswer {
  status: number
  type: string
}

/** The two kinds of start page, whose rewrites are their own, and a page under each. */
const PATHS = ['/', '/de', '/apps', '/de/apps']

export async function unanswered(ask: (request: RouterRequest) => Promise<RouterAnswer>): Promise<string[]> {
  const requests = PATHS.flatMap((path) => [
    { path, isPrefetch: false },
    { path, isPrefetch: true }
  ])
  const answers = await Promise.all(requests.map(async (request) => ({ request, answer: await ask(request) })))

  return answers
    .filter(({ answer }) => answer.status !== 200 || !answer.type.startsWith('text/x-component'))
    .map(
      ({ request, answer }) =>
        `${request.path}${request.isPrefetch ? ', asked for ahead,' : ''} answered ${String(answer.status)} ${answer.type}`
    )
}
