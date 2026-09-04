/**
 * Whether this deployment can answer.
 *
 * Two facts, because they fail separately: the database is reachable, and a run has read a feed recently. A
 * deployment whose database is fine but whose cron stopped serves a catalogue that quietly ages, and only the
 * second number says so.
 *
 * Never cached. A health check served from a cache reports the past, which is the one thing it must not do.
 */
import { hub } from '@/data/hub'
import { CORS_HEADERS } from '@/lib/api/respond'

export async function GET(): Promise<Response> {
  try {
    const lastIndexedAt = await hub().lastIndexedAt()

    return Response.json(
      { database: 'ok', lastIndexedAt },
      { headers: { ...CORS_HEADERS, 'cache-control': 'no-store' } }
    )
  } catch {
    // The reason is a connection string or a database that is down, and neither is something a caller can act
    // on — the status code is what a monitor reads anyway.
    return Response.json(
      { database: 'unreachable', lastIndexedAt: null },
      { status: 503, headers: { ...CORS_HEADERS, 'cache-control': 'no-store' } }
    )
  }
}
