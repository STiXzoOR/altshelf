import { queryOptions } from '@tanstack/react-query'
import type { z } from 'zod'
import type { appSchema, sourceDetailSchema } from '@/lib/api/schemas'
import type { AppTarget, GetTarget, ResolvedApp, ResolvedSource, ResolvedTarget } from '@/modules/storefront/get-links'

/**
 * What a row's Get asks the public API for, on the press (redesign §7.1). A page that already knows its app hands it over
 * and asks nothing.
 *
 * Typed rather than parsed, as the search is: the handler checks its own answer against the same schema.
 */
type ApiApp = z.infer<typeof appSchema>
type ApiSource = z.infer<typeof sourceDetailSchema>
type SourceTarget = Extract<GetTarget, { kind: 'source' }>

/** The API's answers change with a deployment, and a panel closed and opened again is still about the same app. */
const FRESH_MS = 10 * 60_000

/** A reader is waiting in front of it, and is told after this long. */
const LIMIT_MS = 10_000

/** One more try, soon, unless the first has used the time up. */
const RETRY = {
  retry: (failures: number, error: Error) => failures < 1 && error.name !== 'TimeoutError',
  retryDelay: 300
}

async function ask<Body>(path: string): Promise<Body> {
  const response = await fetch(path, { signal: AbortSignal.timeout(LIMIT_MS) })
  if (!response.ok) {
    throw new Error(`${path} answered ${response.status}`)
  }
  return (await response.json()) as Body
}

async function resolveApp(target: AppTarget): Promise<ResolvedApp> {
  const id = encodeURIComponent(target.bundleId)
  const body = await ask<{ app: ApiApp }>(`/api/v1/apps/${id}`)
  const source = target.source
  const carriers =
    source === undefined ? body.app.carriers : body.app.carriers.filter((carrier) => carrier.slug === source)

  return {
    kind: 'app',
    name: target.name,
    pagePath: source === undefined ? `/apps/${id}` : `/sources/${source}/apps/${id}`,
    ...(body.app.iconUrl === undefined ? {} : { iconUrl: body.app.iconUrl }),
    ...(body.app.sensitive === undefined ? {} : { sensitive: body.app.sensitive }),
    copies: carriers.map((carrier) => ({
      slug: carrier.slug,
      sourceName: carrier.name,
      canonical: carrier.canonical,
      feedUrl: carrier.feedUrl,
      hasPalApp: carrier.hasPalApp,
      hasOtherApp: carrier.hasOtherApp,
      kinds: carrier.kinds,
      ...(carrier.version === undefined ? {} : { version: carrier.version }),
      ...(carrier.downloadUrl === undefined ? {} : { downloadUrl: carrier.downloadUrl }),
      ...(carrier.size === undefined ? {} : { size: carrier.size })
    }))
  }
}

async function resolveSource(target: SourceTarget): Promise<ResolvedSource> {
  const body = await ask<{ source: ApiSource }>(`/api/v1/sources/${encodeURIComponent(target.slug)}`)
  const source = body.source

  return {
    kind: 'source',
    name: target.name,
    pagePath: `/sources/${target.slug}`,
    ...(source.iconUrl === undefined ? {} : { iconUrl: source.iconUrl }),
    ...(source.sensitive === undefined ? {} : { sensitive: source.sensitive }),
    feedUrl: source.feedUrl,
    hasPalApp: source.hasPalApp,
    hasOtherApp: source.hasOtherApp,
    appCount: source.appCount,
    trust: source.trust
  }
}

const keyOf = (target: GetTarget): readonly string[] =>
  target.kind === 'app' ? ['app', target.bundleId, target.source ?? ''] : ['source', target.slug]

export const targetQuery = (target: GetTarget) =>
  queryOptions<ResolvedTarget>({
    queryKey: ['get-target', ...keyOf(target)],
    queryFn: () => (target.kind === 'app' ? resolveApp(target) : resolveSource(target)),
    staleTime: FRESH_MS,
    // Without a connection it fails and says so, where the default waits for one behind a spinner.
    networkMode: 'always',
    ...RETRY
  })
