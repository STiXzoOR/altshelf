/**
 * Reading an IPA.
 *
 * An IPA is a zip holding `Payload/<App>.app/`. Everything a version entry needs - the bundle identifier, the
 * version, the minimum iOS, the permissions - is inside it, so a maintainer adding a build they just compiled
 * should never have to retype any of it. Typed values are the ones that end up wrong.
 *
 * Entitlements come from the code-signing blob embedded in the Mach-O binary rather than from any manifest,
 * because that blob is what the device actually enforces.
 */
import { unzipSync } from 'fflate'
import { createHash } from 'node:crypto'
import { parsePlist, type PlistValue } from './plist.ts'

/** The code-signing entitlements blob magic, `0xfade7171`. */
const MAGIC = [0xfa, 0xde, 0x71, 0x71] as const

/** Present on every signed app; listing them would tell a reader nothing. */
const IMPLICIT = new Set(['application-identifier', 'com.apple.developer.team-identifier'])

const APP_INFO = /^Payload\/[^/]+\.app\/Info\.plist$/
const APPEX_INFO = /^Payload\/[^/]+\.app\/PlugIns\/[^/]+\.appex\/Info\.plist$/

export interface IpaInfo {
  bundleIdentifier: string
  name: string
  version: string
  buildVersion?: string
  minOSVersion?: string
  privacy: Record<string, string>
  entitlements: string[]
  size: number
  sha256: string
}

const isObject = (value: PlistValue | undefined): value is Record<string, PlistValue> =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  !(value instanceof Date) &&
  !(value instanceof Uint8Array)

const readU32BE = (bytes: Uint8Array, at: number): number =>
  ((bytes[at]! << 24) | (bytes[at + 1]! << 16) | (bytes[at + 2]! << 8) | bytes[at + 3]!) >>> 0

function indexOfMagic(bytes: Uint8Array, from: number): number {
  for (let at = from; at + 4 <= bytes.length; at += 1) {
    if (
      bytes[at] === MAGIC[0] &&
      bytes[at + 1] === MAGIC[1] &&
      bytes[at + 2] === MAGIC[2] &&
      bytes[at + 3] === MAGIC[3]
    ) {
      return at
    }
  }
  return -1
}

/**
 * Every entitlement key in every embedded blob.
 *
 * A fat binary carries one slice per architecture, each with its own blob, so this scans the whole file rather than
 * stopping at the first match. A blob that does not parse is skipped: the magic is four bytes and will occasionally
 * appear in ordinary data.
 */
export function entitlementsFromMachO(bytes: Uint8Array): string[] {
  const keys = new Set<string>()

  for (let at = indexOfMagic(bytes, 0); at !== -1; at = indexOfMagic(bytes, at + 4)) {
    if (at + 8 > bytes.length) {
      break
    }
    const length = readU32BE(bytes, at + 4)
    if (length <= 8 || at + length > bytes.length) {
      continue
    }

    try {
      const parsed = parsePlist(bytes.subarray(at + 8, at + length))
      if (isObject(parsed)) {
        for (const key of Object.keys(parsed)) {
          keys.add(key)
        }
      }
    } catch {
      // Not a plist payload; the magic matched something else.
    }
  }

  return [...keys]
}

const text = (value: PlistValue | undefined): string | undefined => (typeof value === 'string' ? value : undefined)

/** Identity, permissions and hashes, read out of the file itself. */
export function inspectIpa(bytes: Uint8Array): IpaInfo {
  const plists = unzipSync(bytes, { filter: (file) => APP_INFO.test(file.name) || APPEX_INFO.test(file.name) })

  const infoPath = Object.keys(plists).find((name) => APP_INFO.test(name))
  if (infoPath === undefined) {
    throw new Error('not an IPA: Payload/<App>.app/Info.plist not found')
  }

  const info = parsePlist(plists[infoPath]!)
  if (!isObject(info)) {
    throw new Error('not an IPA: Info.plist is not a dictionary')
  }

  const appDir = infoPath.slice(0, -'Info.plist'.length)

  // App extensions ship their own binaries, and their entitlements are the app's too.
  const executables = new Set<string>()
  const mainExecutable = text(info['CFBundleExecutable'])
  if (mainExecutable !== undefined) {
    executables.add(`${appDir}${mainExecutable}`)
  }

  for (const [name, data] of Object.entries(plists)) {
    if (!APPEX_INFO.test(name)) {
      continue
    }
    const extension = parsePlist(data)
    const executable = isObject(extension) ? text(extension['CFBundleExecutable']) : undefined
    if (executable !== undefined) {
      executables.add(`${name.slice(0, -'Info.plist'.length)}${executable}`)
    }
  }

  const entitlements = new Set<string>()
  for (const data of Object.values(unzipSync(bytes, { filter: (file) => executables.has(file.name) }))) {
    for (const key of entitlementsFromMachO(data)) {
      if (!IMPLICIT.has(key)) {
        entitlements.add(key)
      }
    }
  }

  const privacy: Record<string, string> = {}
  for (const [key, value] of Object.entries(info)) {
    if (key.endsWith('UsageDescription') && typeof value === 'string') {
      privacy[key] = value
    }
  }

  const result: IpaInfo = {
    bundleIdentifier: text(info['CFBundleIdentifier']) ?? '',
    name:
      text(info['CFBundleDisplayName']) ??
      text(info['CFBundleName']) ??
      (appDir.split('/')[1] ?? '').replace(/\.app\/$/, '').replace(/\.app$/, ''),
    version: text(info['CFBundleShortVersionString']) ?? '',
    privacy,
    entitlements: [...entitlements].toSorted(),
    size: bytes.byteLength,
    sha256: createHash('sha256').update(bytes).digest('hex')
  }

  const build = info['CFBundleVersion']
  if (build !== undefined) {
    result.buildVersion = String(build)
  }
  const minimum = text(info['MinimumOSVersion'])
  if (minimum !== undefined) {
    result.minOSVersion = minimum
  }

  return result
}

export interface VersionFromIpaOptions {
  downloadURL: string
  size?: number | undefined
  date: string
  notes?: string | undefined
}

export function versionFromIpa(info: IpaInfo, options: VersionFromIpaOptions): Record<string, unknown> {
  const version: Record<string, unknown> = {
    version: info.version,
    date: options.date,
    downloadURL: options.downloadURL,
    size: options.size ?? info.size,
    sha256: info.sha256
  }

  if (info.buildVersion !== undefined) {
    version['buildVersion'] = info.buildVersion
  }
  if (info.minOSVersion !== undefined) {
    version['minOSVersion'] = info.minOSVersion
  }
  if (options.notes !== undefined && options.notes !== '') {
    version['localizedDescription'] = options.notes
  }

  return version
}
