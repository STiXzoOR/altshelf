/**
 * ADP manifests - the PAL equivalent of an IPA.
 *
 * An ADP is a directory, not a file: a manifest plus variants and deltas. A version pointing at one uses the
 * directory URL, which is why `adpRootURL` exists and why every caller goes through it rather than string-slicing.
 */
import { fetchBytes } from './http.ts'
import type { Io } from './io.ts'

export interface AdpFile {
  id: string
  file: string
  size: number
}

export interface AdpManifest {
  bundleIdentifier: string
  marketplaceID?: string
  version: string
  buildVersion?: string
  minOSVersion?: string
  size: number
  variants: AdpFile[]
  deltas: AdpFile[]
}

/** The directory URL, with a trailing slash and no query or fragment, from a manifest, a directory or a bare URL. */
export function adpRootURL(url: string): string {
  const parsed = new URL(url)
  if (parsed.pathname.endsWith('/manifest.json')) {
    parsed.pathname = parsed.pathname.slice(0, -'manifest.json'.length)
  } else if (!parsed.pathname.endsWith('/')) {
    parsed.pathname += '/'
  }
  parsed.search = ''
  parsed.hash = ''
  return parsed.href
}

const baseName = (path: string): string => path.split('/').pop() ?? ''

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export function parseManifest(raw: unknown): AdpManifest {
  if (!isObject(raw) || !Array.isArray(raw['variants'])) {
    throw new Error('not an ADP manifest: "variants" missing')
  }

  const files = (list: unknown): AdpFile[] =>
    (Array.isArray(list) ? list : []).filter(isObject).map((entry) => ({
      id: String(entry['publicId'] ?? ''),
      file: baseName(String(entry['assetPath'] ?? '')),
      size: isObject(entry['variantDetails']) ? Number(entry['variantDetails']['compressedSize'] ?? 0) : 0
    }))

  const variants = files(raw['variants'])
  const systems = isObject(raw['minimumSystemVersions']) ? raw['minimumSystemVersions'] : {}

  const manifest: AdpManifest = {
    bundleIdentifier: String(raw['bundleId'] ?? ''),
    version: String(raw['shortVersionString'] ?? ''),
    // The largest variant, because that is what a device might actually download.
    size: Math.max(0, ...variants.map((variant) => variant.size)),
    variants,
    deltas: files(raw['deltas'])
  }

  if (raw['appleItemId'] != null) {
    manifest.marketplaceID = String(raw['appleItemId'])
  }
  if (raw['bundleVersion'] != null) {
    manifest.buildVersion = String(raw['bundleVersion'])
  }
  if (typeof systems['ios'] === 'string') {
    manifest.minOSVersion = systems['ios']
  }

  return manifest
}

export interface VersionFromManifestOptions {
  manifestURL: string
  date: string
  notes?: string | undefined
  /** When the ADP is published as GitHub release assets, the base those assets sit under. */
  releaseBase?: string | undefined
}

export function versionFromManifest(
  manifest: AdpManifest,
  options: VersionFromManifestOptions
): Record<string, unknown> {
  const version: Record<string, unknown> = {
    version: manifest.version,
    date: options.date,
    downloadURL: adpRootURL(options.manifestURL),
    size: manifest.size
  }

  if (manifest.buildVersion !== undefined) {
    version['buildVersion'] = manifest.buildVersion
  }
  if (manifest.minOSVersion !== undefined) {
    version['minOSVersion'] = manifest.minOSVersion
  }
  if (options.notes !== undefined && options.notes !== '') {
    version['localizedDescription'] = options.notes
  }

  if (options.releaseBase !== undefined) {
    const base = options.releaseBase.replace(/\/+$/, '')
    const assets: Record<string, string> = { manifest: `${base}/manifest.json`, signature: `${base}/signature` }
    for (const file of [...manifest.variants, ...manifest.deltas]) {
      assets[file.file.replace(/\.[^.]+$/, '')] = `${base}/${file.file}`
    }
    version['assetURLs'] = assets
  }

  return version
}

export interface FetchedManifest {
  manifest: AdpManifest
  /** The URL the manifest was actually read from, which a version's downloadURL is derived from. */
  manifestURL: string
  lastModified: string | null
}

export async function fetchManifest(io: Io, url: string): Promise<FetchedManifest> {
  const manifestURL = url.endsWith('manifest.json') ? url : `${adpRootURL(url)}manifest.json`
  const fetched = await fetchBytes(io, manifestURL)

  let raw: unknown
  try {
    raw = JSON.parse(new TextDecoder().decode(fetched.bytes))
  } catch {
    throw new Error(`${manifestURL} is not JSON`)
  }

  return { manifest: parseManifest(raw), manifestURL, lastModified: fetched.lastModified }
}
