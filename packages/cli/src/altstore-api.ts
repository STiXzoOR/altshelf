/**
 * The AltStore PAL REST API.
 *
 * PAL is the EU marketplace path: a notarized ADP is handed to AltStore, which processes it and hosts the result.
 * The base is overridable through `Io.env` so a maintainer can point at a staging instance, and so a test does not
 * have to intercept the real host.
 */
import { fetchJson } from './http.ts'
import type { Io } from './io.ts'

const base = (io: Io): string => (io.env['ALTSTORE_API_BASE'] ?? 'https://api.altstore.io').replace(/\/+$/, '')

async function call<T>(io: Io, method: string, path: string, body?: unknown): Promise<T> {
  const url = `${base(io)}${path}`
  const init: RequestInit = {
    method,
    headers: { accept: 'application/json', ...(body === undefined ? {} : { 'content-type': 'application/json' }) }
  }
  if (body !== undefined) {
    init.body = JSON.stringify(body)
  }

  const response = await io.fetch(url, init)

  const text = await response.text()
  let data: unknown = null
  try {
    data = text === '' ? null : JSON.parse(text)
  } catch {
    data = { raw: text }
  }

  if (!response.ok) {
    const detail =
      typeof data === 'object' && data !== null && 'error' in data
        ? `: ${String(data.error)}`
        : text === ''
          ? ''
          : `: ${text.slice(0, 200)}`
    throw new Error(`${method} ${path} returned HTTP ${response.status}${detail}`)
  }

  return data as T
}

export interface DeveloperRegistration {
  /** Paste into App Store Connect, Integrations, Marketplace. */
  token: string
  expiration: string
}

export interface AdpState {
  /** Present while AltStore is still processing the ADP. */
  status?: string
  /** Present once it is ready. */
  downloadURL?: string
}

/** The token goes into App Store Connect, Integrations, Marketplace. */
export const registerDeveloper = (io: Io, developerID: string, email: string): Promise<DeveloperRegistration> =>
  call(io, 'POST', '/register', { developerID, email })

/** A status while processing, a download URL when ready. */
export const adpStatus = (io: Io, adpID: string): Promise<AdpState> =>
  call(io, 'GET', `/adps/${encodeURIComponent(adpID)}`)

export const processADP = (io: Io, adpID: string): Promise<AdpState> => call(io, 'POST', '/adps', { adpID })

/** Lists the source on explore.alt.store. */
export const federateSource = (io: Io, source: string): Promise<unknown> => call(io, 'POST', '/federate', { source })

export { fetchJson }
