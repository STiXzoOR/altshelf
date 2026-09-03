/**
 * Fetching, with the rules spec section 12 sets.
 *
 * The indexer has the strict version of this because it fetches URLs strangers published. The CLI fetches URLs a
 * maintainer typed, which is a lower bar, but the caps still apply: an accidental `http://` is worth refusing, and
 * a feed that streams forever should time out rather than fill memory.
 *
 * Every call goes through `Io.fetch`, so tests use MSW and never open a socket.
 */
import type { Io } from './io.ts'

/** Spec section 12: 16 MB and 15 seconds. */
export const MAX_BYTES = 16 * 1024 * 1024
export const TIMEOUT_MS = 15_000

export const userAgent = (version: string): string => `AltShelf/${version} (+https://altshelf.app)`

export interface FetchOptions {
  headers?: Record<string, string>
  /** Allow `http://`. Only for a local development server. */
  insecure?: boolean
  timeoutMs?: number
}

export interface FetchedBytes {
  bytes: Uint8Array
  /** The server's `last-modified`, when it sent one. */
  lastModified: string | null
}

export interface LoadedBytes {
  bytes: Uint8Array
  /** Present only when the bytes came from a URL; a local file has none. */
  url?: string
}

export class HttpError extends Error {
  readonly status: number
  readonly url: string

  constructor(url: string, status: number) {
    super(`GET ${url} returned HTTP ${status}`)
    this.name = 'HttpError'
    this.url = url
    this.status = status
  }
}

function assertAllowed(url: string, options: FetchOptions): void {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new TypeError(`not a URL: ${url}`)
  }
  if (parsed.protocol !== 'https:' && !(options.insecure === true && parsed.protocol === 'http:')) {
    throw new TypeError(`refusing a non-https URL: ${url}`)
  }
}

/** Raw bytes, with the size cap enforced while reading rather than after. */
export async function fetchBytes(io: Io, url: string, options: FetchOptions = {}): Promise<FetchedBytes> {
  assertAllowed(url, options)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? TIMEOUT_MS)

  try {
    const response = await io.fetch(url, {
      headers: options.headers ?? {},
      redirect: 'follow',
      signal: controller.signal
    })
    if (!response.ok) {
      throw new HttpError(url, response.status)
    }

    const bytes = new Uint8Array(await response.arrayBuffer())
    if (bytes.byteLength > MAX_BYTES) {
      throw new Error(`${url} is ${bytes.byteLength} bytes, over the ${MAX_BYTES} byte cap`)
    }

    return { bytes, lastModified: response.headers.get('last-modified') }
  } finally {
    clearTimeout(timer)
  }
}

export async function fetchJson<T = unknown>(io: Io, url: string, options: FetchOptions = {}): Promise<T> {
  const fetched = await fetchBytes(io, url, {
    ...options,
    headers: { accept: 'application/json', ...options.headers }
  })
  return JSON.parse(new TextDecoder().decode(fetched.bytes)) as T
}

/** Bytes from an https URL or from a local path, so a command takes either without caring. */
export async function loadBytes(io: Io, pathOrUrl: string, options: FetchOptions = {}): Promise<LoadedBytes> {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    const fetched = await fetchBytes(io, pathOrUrl, options)
    return { bytes: fetched.bytes, url: pathOrUrl }
  }
  return { bytes: await io.fs.read(pathOrUrl.startsWith('/') ? pathOrUrl : `${io.cwd}/${pathOrUrl}`) }
}

/** A HEAD, falling back to a ranged GET for the servers that answer 405 to HEAD. */
export async function probe(io: Io, url: string, options: FetchOptions = {}): Promise<number> {
  assertAllowed(url, options)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? TIMEOUT_MS)

  try {
    const head = await io.fetch(url, { method: 'HEAD', redirect: 'follow', signal: controller.signal })
    if (head.status !== 405 && head.status !== 501) {
      return head.status
    }

    const ranged = await io.fetch(url, {
      method: 'GET',
      headers: { range: 'bytes=0-0' },
      redirect: 'follow',
      signal: controller.signal
    })
    return ranged.status
  } finally {
    clearTimeout(timer)
  }
}
