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

## A page depends on its address alone

The edge keeps one copy of a page per address and hands it to everybody until the next deployment (ADR 0048). So a page
never reads `cookies()` or `headers()`, calls `setRequestLocale` before anything that translates, in `generateMetadata`
too, and takes the store from its own path. It says which way it is kept: `dynamic = 'error'` when the path describes
it, or `dynamic = 'force-dynamic'` and a line in `QUERY_PAGES` (`apps/web/lib/store-routes.ts`) when it reads the query.
Nothing on it is worded relative to now, because it is read up to a day later.

### GOOD

```tsx
export const dynamic = 'error'

export default async function NewsPage(props: PageProps<'/[locale]/[store]/news'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const items = await hub().news(PAGE_SIZE, storeOf(params.store))
}
```

### BAD

```tsx
export default async function NewsPage() {
  const jar = await cookies()
  const items = await hub().news(PAGE_SIZE, storeOf(jar.get(STORE_COOKIE)?.value))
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
