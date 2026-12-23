/**
 * Regenerates `lib/image-hosts.ts` from the registry.
 *
 * `next/image` will only optimise a host named in `remotePatterns`, and the alternative — `hostname: '**'` — turns
 * `/_next/image` into an image proxy anyone can point at anything and bill us for. So the allowlist is derived from
 * the sources we actually carry, and `apps/web/__tests__/conventions/image-hosts.test.ts` fails when the committed
 * file names a host no source uses, or covers noticeably fewer sources than this would.
 *
 * Next caps `remotePatterns` at fifty entries, and the registry serves from 178 hosts across 135 registrable
 * domains, so the list cannot simply be every host. Two things close the gap. Hosts collapse to the domain they
 * share — every `<user>.github.io` is one `**.github.io` — and the patterns are then ranked by how many sources
 * each covers and cut at the cap. What falls off the end still renders: `isOptimisableImage` marks it `unoptimized`
 * rather than letting `next/image` throw on a host it was not configured for.
 *
 * Run with `pnpm --filter @altshelf/web images:sync`.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '../../..')
const sourcesDir = join(root, 'packages/registry/registry/sources')
const outPath = join(root, 'apps/web/lib/image-hosts.ts')

/** Next's own limit. Exceeding it is a fatal config error, not a warning. */
export const PATTERN_LIMIT = 50

/** Suffixes that are a registrar's, not a publisher's, so the label in front of them is the site. */
const PUBLIC_SUFFIXES = [
  'github.io',
  'githubusercontent.com',
  'pages.dev',
  'vercel.app',
  'netlify.app',
  'workers.dev',
  'web.app',
  'firebaseapp.com'
]

function domainOf(hostname: string): string {
  const suffix = PUBLIC_SUFFIXES.find((candidate) => hostname.endsWith(`.${candidate}`))
  if (suffix !== undefined) {
    return suffix
  }
  const labels = hostname.split('.')
  return labels.length > 2 ? labels.slice(-2).join('.') : hostname
}

function hostnames(): string[] {
  const found: string[] = []

  for (const file of readdirSync(sourcesDir).filter((name) => name.endsWith('.json'))) {
    const entry: unknown = JSON.parse(readFileSync(join(sourcesDir, file), 'utf8'))
    if (typeof entry !== 'object' || entry === null || !('url' in entry) || typeof entry.url !== 'string') {
      continue
    }
    try {
      found.push(new URL(entry.url).hostname)
    } catch {
      // A malformed URL is the registry lint's problem, not this script's.
    }
  }

  return found
}

/**
 * The patterns, most-covered first, cut at Next's limit.
 *
 * A domain gets `**.domain` when the registry only ever names subdomains of it, the bare domain when it only ever
 * names the apex, and both when it names both — because `**.example.com` does not match `example.com` itself.
 */
export function patternsFromRegistry(): string[] {
  const weight = new Map<string, number>()

  for (const hostname of hostnames()) {
    const domain = domainOf(hostname)
    const pattern = hostname === domain ? domain : `**.${domain}`
    weight.set(pattern, (weight.get(pattern) ?? 0) + 1)
  }

  return [...weight.entries()]
    .toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, PATTERN_LIMIT)
    .map(([pattern]) => pattern)
}

/** How many sources are served from a host one of these patterns names. */
export function sourcesCovered(patterns: readonly string[]): number {
  return hostnames().filter((hostname) =>
    patterns.some((pattern) => (pattern.startsWith('**.') ? hostname.endsWith(pattern.slice(2)) : hostname === pattern))
  ).length
}

export function fileFrom(patterns: readonly string[]): string {
  return `/**
 * The hosts whose artwork \`next/image\` may optimise, generated from the registry by
 * \`pnpm --filter @altshelf/web images:sync\`. Do not edit.
 *
 * Next caps \`remotePatterns\` at ${PATTERN_LIMIT} entries and the registry serves from far more hosts than that, so these
 * are the patterns covering the most sources rather than all of them. Anything not matched here still renders —
 * \`isOptimisableImage\` marks it \`unoptimized\` — because \`next/image\` throws on a host it was not configured for, and
 * a source page that throws because a publisher moved their CDN is worse than one with an unoptimised icon.
 */
export const IMAGE_PATTERNS: readonly string[] = [
${patterns.map((pattern) => `  '${pattern}'`).join(',\n')}
]

/** Whether \`next/image\` may transform this URL, or must pass it through untouched. */
export function isOptimisableImage(url: string | undefined): boolean {
  if (url === undefined) {
    return false
  }

  try {
    const hostname = new URL(url).hostname

    return IMAGE_PATTERNS.some((pattern) =>
      pattern.startsWith('**.') ? hostname.endsWith(pattern.slice(2)) : hostname === pattern
    )
  } catch {
    return false
  }
}
`
}

if (process.argv[1] === import.meta.filename) {
  writeFileSync(outPath, fileFrom(patternsFromRegistry()))
  console.log(`wrote ${outPath}`)
}
