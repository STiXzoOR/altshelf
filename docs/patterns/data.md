# Data

Read this before fetching anything, in a component or on the server. The contract is spec section 7.

## Render on the server; reach for a client fetch only when the interaction is genuinely incremental

Pages render from the database, not from a feed at request time. Roughly a quarter of feeds are offline at any moment
and about forty per cent send no CORS headers, so a browser fetch of a feed produces a broken page for reasons the
visitor cannot act on. The indexer fetches; pages read what it stored.

### GOOD

```tsx
export default async function SourcePage(props: SourcePageProps) {
  const params = await props.params
  const source = await sources.bySlug(db, params.slug)
  return <SourceStorefront source={source} />
}
```

### BAD

```tsx
'use client'
export default function SourcePage() {
  const [source, setSource] = useState(null)
  useEffect(() => {
    fetch('https://some-third-party-source.example/source.json')
      .then((r) => r.json())
      .then(setSource)
  }, [])
}
```

## Cache with `use cache` and invalidate by tag

Cache components are what make tens of thousands of pages affordable. A cached function declares the tags it belongs to,
and the indexer invalidates those tags when it writes. Never cache with a time-to-live where a tag would do — a stale
page that nothing can invalidate is worse than an uncached one.

### GOOD

```ts
export async function appsForSource(sourceId: string) {
  'use cache'
  cacheTag(`source:${sourceId}`)
  cacheLife('days')
  return db.query.apps.findMany({ where: eq(apps.sourceId, sourceId) })
}
```

### BAD

```ts
export async function appsForSource(sourceId: string) {
  'use cache'
  cacheLife({ revalidate: 60 })
  return db.query.apps.findMany({ where: eq(apps.sourceId, sourceId) })
}
```

## Pages talk to a repository, never to Drizzle directly

A page that builds its own query couples the interface to the schema, and makes the query impossible to test without a
database. The repository is the seam: it takes the database handle and domain arguments, and returns the canonical
shape. The handle is passed rather than imported, because three drivers are in play — Neon's HTTP one for a request-time
read, its pooled one for the indexer, and PGlite in tests — and picking one by sniffing the environment is how a page
ends up holding a connection pool open in a serverless function.

Two rules live behind the seam rather than in a caller: a blocked source is invisible to every read, and a blocked
source is never due for fetching. Every caller needs both, and the caller that forgets the first has written a
disclosure bug rather than a slow page.

### GOOD

```ts
const source = await sources.bySlug(db, params.slug)
```

### BAD

```tsx
const source = await db.select().from(sourcesTable).where(eq(sourcesTable.slug, slug)).limit(1)
```

## Fetching third-party feeds has rules, and they are not optional

Server-side fetching of a source's feed is HTTPS only, resolves DNS before connecting and refuses private, loopback,
link-local and metadata ranges, follows at most five redirects, caps the body at 16 MB, times out at 15 seconds and
sends a fixed User-Agent. These exist because the URLs come from strangers. The fetcher in the indexer is the only place
that fetches; nothing else opens a socket to a source.
