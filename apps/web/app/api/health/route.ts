/**
 * Whether this deployment can answer.
 *
 * Three facts, because they fail separately: the secrets are all here, the database is reachable, and a run has read a
 * feed recently. A deployment whose database is fine but whose cron stopped serves a catalogue that quietly ages, and
 * only the last one says so. The secrets are checked here because production is built where they are not: `env.ts`
 * validates them when it is imported, and `deploy.yml` asks this route before it calls a deployment good.
 *
 * Never cached. A health check served from a cache reports the past, which is the one thing it must not do.
 */
import { hub } from '@/data/hub'
import { CORS_HEADERS } from '@/lib/api/respond'

const HEADERS = { ...CORS_HEADERS, 'cache-control': 'no-store' }

export async function GET(): Promise<Response> {
  try {
    await import('@/env')
  } catch (error) {
    // The error names the variable, so it goes to the log. The answer is public and names nothing.
    console.error(error)
    return Response.json({ configuration: 'incomplete', lastIndexedAt: null }, { status: 503, headers: HEADERS })
  }

  try {
    const lastIndexedAt = await hub().lastIndexedAt()

    return Response.json({ database: 'ok', lastIndexedAt }, { headers: HEADERS })
  } catch {
    // The reason is a connection string or a database that is down, and neither is something a caller can act
    // on — the status code is what a monitor reads anyway.
    return Response.json({ database: 'unreachable', lastIndexedAt: null }, { status: 503, headers: HEADERS })
  }
}
