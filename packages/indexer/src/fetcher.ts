/**
 * The only thing in this repository that opens a socket to a stranger's URL.
 *
 * Every rule here comes from spec §12 and each one is a security requirement rather than a tuning knob. Relaxing one
 * to make a single source index is the anti-pattern named in this package's AGENTS.md, because the URLs are supplied
 * by submissions, a crawler and third-party directories — none of which this project controls.
 *
 * The shape is a returned outcome rather than a thrown error. A quarter of feeds are offline at any moment (spec §2),
 * so failure is the ordinary case: a run that had to try/catch every source would be written around the exception
 * rather than around the work.
 */
import { createHash } from 'node:crypto'
import { lookup as dnsLookup } from 'node:dns/promises'
import { assertPublicAddress } from './guard.ts'
import { readCapped } from './read-capped.ts'

export type FetchErrorReason =
  | 'not-https'
  | 'refused-address'
  | 'dns'
  | 'too-many-redirects'
  | 'too-large'
  | 'timeout'
  | 'http-error'
  | 'network'

export interface FetchOk {
  status: 'ok'
  /** The URL the body actually came from, which is not the requested one when a redirect was followed. */
  url: string
  httpStatus: number
  bytes: Uint8Array
  contentHash: string
  etag: string | null
  lastModified: string | null
  durationMs: number
}

export interface FetchUnchanged {
  status: 'unchanged'
  httpStatus: number
  durationMs: number
}

export interface FetchFailed {
  status: 'error'
  reason: FetchErrorReason
  message: string
  httpStatus?: number
  durationMs: number
}

export type FetchOutcome = FetchOk | FetchUnchanged | FetchFailed

export interface FetchFeedOptions {
  /** Injected so a test can decide what a hostname resolves to without touching a resolver. */
  lookup?: (hostname: string) => Promise<string[]>
  etag?: string | null
  lastModified?: string | null
  maxBytes?: number
  maxRedirects?: number
  timeoutMs?: number
  /** Goes into the User-Agent. The caller knows the release; this module does not. */
  version?: string
  /**
   * Extra request headers — an `authorization` for GitHub's API, an `accept` for a directory. The User-Agent is
   * not one of them: the identity every request carries is this module's to set, never a caller's to replace.
   */
  headers?: Record<string, string>
  now?: () => number
}

export const MAX_BYTES = 16 * 1024 * 1024
export const MAX_REDIRECTS = 5
export const TIMEOUT_MS = 15_000

/** Lets go of a body we are not going to read, without waiting on the other end to agree. */
function discard(response: Response): void {
  void response.body?.cancel().catch(() => {})
}

async function defaultLookup(hostname: string): Promise<string[]> {
  const answers = await dnsLookup(hostname, { all: true, verbatim: true })
  return answers.map((answer) => answer.address)
}

export async function fetchFeed(url: string, options: FetchFeedOptions = {}): Promise<FetchOutcome> {
  const lookup = options.lookup ?? defaultLookup
  const maxBytes = options.maxBytes ?? MAX_BYTES
  const maxRedirects = options.maxRedirects ?? MAX_REDIRECTS
  const now = options.now ?? Date.now
  const started = now()
  const since = () => now() - started

  const failed = (reason: FetchErrorReason, message: string, httpStatus?: number): FetchFailed => ({
    status: 'error',
    reason,
    message,
    ...(httpStatus === undefined ? {} : { httpStatus }),
    durationMs: since()
  })

  // One deadline for the whole operation, redirects and body included. A per-hop timeout would let six slow hops
  // add up to well past the limit.
  const signal = AbortSignal.timeout(options.timeoutMs ?? TIMEOUT_MS)

  const headers: Record<string, string> = {
    accept: 'application/json, text/json, text/plain, */*',
    'accept-encoding': 'gzip, deflate, br',
    ...Object.fromEntries(
      Object.entries(options.headers ?? {}).filter(([name]) => name.toLowerCase() !== 'user-agent')
    ),
    'user-agent': `AltShelf/${options.version ?? '0.0.0'} (+https://altshelf.app)`
  }
  if (options.etag != null) {
    headers['if-none-match'] = options.etag
  }
  if (options.lastModified != null) {
    headers['if-modified-since'] = options.lastModified
  }

  let current = url

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    let parsed: URL
    try {
      parsed = new URL(current)
    } catch {
      return failed('not-https', `${current} is not an absolute URL`)
    }

    // Checked before anything resolves, so an ineligible URL never becomes a DNS query either.
    if (parsed.protocol !== 'https:') {
      return failed('not-https', `${parsed.protocol}// is refused; sources are HTTPS only`)
    }

    let addresses: string[]
    try {
      addresses = await lookup(parsed.hostname)
    } catch (error) {
      return failed('dns', error instanceof Error ? error.message : `could not resolve ${parsed.hostname}`)
    }

    try {
      // Every answer, not the first: a hostname that resolves to one public and one private address would
      // otherwise be a coin toss decided by resolver ordering.
      for (const address of addresses) {
        assertPublicAddress(address)
      }
    } catch (error) {
      return failed('refused-address', error instanceof Error ? error.message : 'refused address')
    }

    let response: Response
    try {
      response = await fetch(current, { headers, redirect: 'manual', signal })
    } catch (error) {
      if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
        return failed('timeout', `no response within the deadline`)
      }
      return failed('network', error instanceof Error ? error.message : 'request failed')
    }

    if (response.status === 304) {
      discard(response)
      return { status: 'unchanged', httpStatus: 304, durationMs: since() }
    }

    const location = response.headers.get('location')
    if (response.status >= 300 && response.status < 400 && location !== null) {
      discard(response)
      current = new URL(location, current).toString()
      continue
    }

    if (!response.ok) {
      discard(response)
      return failed('http-error', `${response.status} ${response.statusText}`.trim(), response.status)
    }

    // The declared length is refused on the header alone, so an oversize body is never pulled at all.
    const declared = Number(response.headers.get('content-length'))
    if (Number.isFinite(declared) && declared > maxBytes) {
      discard(response)
      return failed('too-large', `declared ${declared} bytes, over the ${maxBytes} cap`)
    }

    if (response.body === null) {
      return failed('network', 'response had no body')
    }

    let bytes: Uint8Array | null
    try {
      bytes = await readCapped(response.body, maxBytes)
    } catch (error) {
      if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
        return failed('timeout', 'body did not arrive within the deadline')
      }
      return failed('network', error instanceof Error ? error.message : 'body could not be read')
    }

    if (bytes === null) {
      return failed('too-large', `body passed the ${maxBytes} byte cap`)
    }

    return {
      status: 'ok',
      url: current,
      httpStatus: response.status,
      bytes,
      contentHash: createHash('sha256').update(bytes).digest('hex'),
      etag: response.headers.get('etag'),
      lastModified: response.headers.get('last-modified'),
      durationMs: since()
    }
  }

  return failed('too-many-redirects', `more than ${maxRedirects} redirects`)
}
