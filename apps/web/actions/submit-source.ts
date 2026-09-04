'use server'

/**
 * The server action behind `/submit`.
 *
 * Glue and nothing else: the seven steps of spec §10 live in `modules/submit/run.ts`, where a test can hand them a
 * spy for every side effect. This file is where the real ones are named — the firewall's rate limit, BotID, the
 * registry as the database holds it, the bundled declined list, the App client from the validated environment, and
 * the indexer's fetcher — and it exports exactly one function of one argument, because a server action's every
 * parameter is something a client can choose.
 *
 * The rate limit is `submit`, five per hour per address, and it is a Firewall rule the deployment has to define
 * with that id; when the rule does not exist the check answers `not-found` and lets the request through, so a
 * deployment without it is unlimited rather than closed.
 */
import { headers } from 'next/headers'
import { checkRateLimit } from '@vercel/firewall'
import { checkBotId } from 'botid/server'
import { fetchFeed } from '@altshelf/indexer/fetcher'
import { appClient } from '@altshelf/indexer/github-app'
import { DECLINED } from '@altshelf/registry/declined-list'
import { registryIndexOf } from '@/data/db/registry'
import { env } from '@/env'
import type { SubmitResult } from '@/modules/submit/result'
import { runSubmission } from '@/modules/submit/run'

/** The Firewall rule id spec §10 names. */
const RATE_LIMIT_ID = 'submit'

/**
 * Whether Vercel's runtime is underneath us.
 *
 * Both platform checks need it. BotID reads the request through this context and throws without it; the
 * Firewall's rate limit asks the request's own host over TLS and, off Vercel, never hears back. So off Vercel — the
 * end-to-end suite, a checkout, someone else's host — neither is asked: the rate limit answers "not limited" and the
 * bot check is bypassed as human, there and only there. On Vercel a failure stays a failure, because fail-open
 * protection is no protection.
 */
const VERCEL_REQUEST_CONTEXT = Symbol.for('@vercel/request-context')
const onVercel = (): boolean => VERCEL_REQUEST_CONTEXT in globalThis

export async function submitSource(input: unknown): Promise<SubmitResult> {
  return runSubmission(input, {
    rateLimit: async () => {
      if (!onVercel()) {
        return false
      }
      const verdict = await checkRateLimit(RATE_LIMIT_ID, { headers: await headers() })
      return verdict.rateLimited
    },
    botCheck: async () => {
      const verdict = await checkBotId(
        onVercel() ? {} : { developmentOptions: { isDevelopment: true, bypass: 'HUMAN' } }
      )
      return verdict.isBot
    },
    registry: registryIndexOf,
    declined: DECLINED,
    github: appClient({
      appId: env.GITHUB_APP_ID,
      privateKey: env.GITHUB_APP_PRIVATE_KEY,
      installationId: env.GITHUB_APP_INSTALLATION_ID
    }),
    fetchFeed: (url) => fetchFeed(url),
    now: () => new Date()
  })
}
