/**
 * A source's content tree: `source.meta.json`, `apps/<bundleIdentifier>.json`, `news/<identifier>.json`.
 *
 * This is what a maintainer edits, and it is deliberately not the canonical shape. One app per file is what makes a
 * pull request against a source readable; `build` is what merges the tree into the two feeds AltStore fetches.
 *
 * Everything here goes through `Io`, so a test drives it with an in-memory filesystem.
 */
import { type AppLike, settleKinds, versionKind, type VersionLike } from '@altshelf/core/kinds'
import { imageSize } from './images.ts'
import type { Io } from './io.ts'

export interface Entry<T> {
  /** Repository-relative, for diagnostics. */
  file: string
  /** The file's basename, which must equal the identifier inside it. */
  name: string
  data: T
}

export interface Tree {
  meta: Record<string, unknown>
  apps: Entry<Record<string, unknown>>[]
  news: Entry<Record<string, unknown>>[]
}

export class ContentError extends Error {
  readonly file: string

  constructor(message: string, file: string) {
    super(message)
    this.name = 'ContentError'
    this.file = file
  }
}

/**
 * Known keys first in this order, the rest alphabetically.
 *
 * The point is a deterministic file: two maintainers adding the same app get the same bytes, so a diff shows the
 * change and nothing else. Taken from the predecessor unchanged, because existing content files are in this order
 * and reordering them would produce a diff touching every line of every file.
 */
export const KEY_ORDER = {
  source: [
    'name',
    'identifier',
    'subtitle',
    'description',
    'iconURL',
    'headerURL',
    'website',
    'fediUsername',
    'patreonURL',
    'tintColor',
    'nsfw',
    'featuredApps',
    'localizedSubtitles',
    'localizedDescriptions',
    'apps',
    'news'
  ],
  app: [
    'name',
    'bundleIdentifier',
    'marketplaceID',
    'developerName',
    'subtitle',
    'localizedDescription',
    'iconURL',
    'tintColor',
    'category',
    'screenshots',
    'versions',
    'appPermissions',
    'patreon',
    'localizedSubtitles',
    'localizedDescriptions'
  ],
  version: [
    'version',
    'buildVersion',
    'marketingVersion',
    'date',
    'localizedDescription',
    'downloadURL',
    'size',
    'sha256',
    'assetURLs',
    'minOSVersion',
    'maxOSVersion',
    'localizedDescriptions'
  ],
  news: ['title', 'identifier', 'caption', 'date', 'tintColor', 'imageURL', 'notify', 'url', 'appID']
} as const

/** Keys that exist only for authoring and never reach a published feed. */
const STRIP = {
  meta: ['$schema', 'baseURL', 'overrides'],
  app: ['$schema', 'upstream'],
  version: ['kind'],
  news: ['$schema']
} as const

export function orderKeys(value: Record<string, unknown>, order: readonly string[]): Record<string, unknown> {
  const ordered: Record<string, unknown> = {}
  for (const key of order) {
    if (key in value) {
      ordered[key] = value[key]
    }
  }
  for (const key of Object.keys(value).toSorted()) {
    if (!(key in ordered)) {
      ordered[key] = value[key]
    }
  }
  return ordered
}

const omit = (value: Record<string, unknown>, keys: readonly string[]): Record<string, unknown> => {
  const rest = { ...value }
  for (const key of keys) {
    delete rest[key]
  }
  return rest
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

async function readJson(io: Io, relative: string): Promise<Record<string, unknown>> {
  let text: string
  try {
    text = await io.fs.readText(`${io.cwd}/${relative}`)
  } catch (error) {
    throw new ContentError(`cannot read ${relative}: ${error instanceof Error ? error.message : error}`, relative)
  }
  try {
    const parsed: unknown = JSON.parse(text)
    if (!isObject(parsed)) {
      throw new Error('not an object')
    }
    return parsed
  } catch (error) {
    throw new ContentError(`invalid JSON in ${relative}: ${error instanceof Error ? error.message : error}`, relative)
  }
}

async function readJsonDir(io: Io, directory: string): Promise<Entry<Record<string, unknown>>[]> {
  let names: string[]
  try {
    names = await io.fs.list(`${io.cwd}/${directory}`)
  } catch {
    return []
  }

  const entries: Entry<Record<string, unknown>>[] = []
  for (const fileName of names.filter((name) => name.endsWith('.json')).toSorted()) {
    const file = `${directory}/${fileName}`
    entries.push({ file, name: fileName.slice(0, -'.json'.length), data: await readJson(io, file) })
  }
  return entries
}

export async function loadTree(io: Io): Promise<Tree> {
  return {
    meta: await readJson(io, 'source.meta.json'),
    apps: await readJsonDir(io, 'apps'),
    news: await readJsonDir(io, 'news')
  }
}

async function writeJson(io: Io, relative: string, data: Record<string, unknown>): Promise<string> {
  const path = `${io.cwd}/${relative}`
  await io.fs.mkdir(path.slice(0, path.lastIndexOf('/')))
  await io.fs.write(path, `${JSON.stringify(data, null, 2)}\n`)
  return relative
}

export function normalizeAppFile(app: Record<string, unknown>): Record<string, unknown> {
  const ordered = orderKeys({ $schema: '../schema/app.schema.json', ...app }, ['$schema', ...KEY_ORDER.app, 'upstream'])
  if (Array.isArray(ordered['versions'])) {
    ordered['versions'] = ordered['versions'].map((version: unknown) =>
      isObject(version) ? orderKeys(version, ['kind', ...KEY_ORDER.version]) : version
    )
  }
  return ordered
}

export const writeApp = (io: Io, app: Record<string, unknown>): Promise<string> =>
  writeJson(io, `apps/${String(app['bundleIdentifier'])}.json`, normalizeAppFile(app))

export const writeNews = (io: Io, item: Record<string, unknown>): Promise<string> =>
  writeJson(
    io,
    `news/${String(item['identifier'])}.json`,
    orderKeys({ $schema: '../schema/news.schema.json', ...item }, ['$schema', ...KEY_ORDER.news])
  )

export const writeMeta = (io: Io, meta: Record<string, unknown>): Promise<string> =>
  writeJson(
    io,
    'source.meta.json',
    orderKeys(meta, [
      '$schema',
      'baseURL',
      ...KEY_ORDER.source.filter((key) => key !== 'apps' && key !== 'news'),
      'overrides'
    ])
  )

const versionsOf = (app: Record<string, unknown>): Record<string, unknown>[] =>
  (Array.isArray(app['versions']) ? app['versions'] : []).filter(isObject)

/** An app of a tree, as the kind detection reads one. */
export interface TreeApp {
  data: Record<string, unknown>
  versions: Record<string, unknown>[]
  marketplaceID: unknown
}

/** Every app of a tree. A hand-written file may hold anything under `versions`, so only what is a version is kept. */
export const appsOf = (tree: Tree): TreeApp[] =>
  tree.apps.map((entry) => ({
    data: entry.data,
    versions: versionsOf(entry.data),
    marketplaceID: entry.data['marketplaceID']
  }))

/**
 * Puts a version at the front of an app's list.
 *
 * Index 0 is what AltStore treats as the latest release, so order is meaning, not presentation. A duplicate of the
 * same kind, version and build is refused unless `force` replaces it - re-adding a version by accident is how a
 * source ends up offering two different downloads under one version number.
 */
export interface PrependVersionOptions {
  /** Replace a matching version rather than refusing to add a second. */
  force?: boolean
  /** Every app of the tree, which can say what a link alone does not (`settleKinds`). */
  source?: readonly AppLike[]
}

interface BuiltVersion extends VersionLike {
  buildVersion?: unknown
}

export function prependVersion(
  app: Record<string, unknown>,
  version: Record<string, unknown>,
  options: PrependVersionOptions = {}
): Record<string, unknown> {
  const identity = (candidate: BuiltVersion) =>
    `${versionKind(candidate) ?? '?'}|${String(candidate.version)}|${String(candidate.buildVersion ?? '')}`

  const versions = versionsOf(app)
  // Settled only to compare: what is written back is what the file said.
  const [settled] = settleKinds([
    { marketplaceID: app['marketplaceID'], versions: [version, ...versions] },
    ...(options.source ?? [])
  ])
  const [added, ...existing] = (settled?.versions ?? []).map(identity)
  const duplicate = existing.indexOf(added ?? '')

  if (duplicate !== -1 && options.force !== true) {
    throw new ContentError(
      `version ${String(version['version'])} (${String(version['buildVersion'] ?? 'no build')}) already exists at index ${duplicate}; use --force to replace it`,
      `apps/${String(app['bundleIdentifier'])}.json`
    )
  }

  return { ...app, versions: [version, ...versions.filter((_, index) => index !== duplicate)] }
}

/** Keys whose string value is a URL. Taken from the predecessor, where the list was established against real feeds. */
const URL_KEYS = new Set(['iconURL', 'headerURL', 'website', 'patreonURL', 'downloadURL', 'imageURL', 'url'])

const isAbsolute = (value: string): boolean => {
  try {
    return new URL(value).protocol !== ''
  } catch {
    return false
  }
}

/**
 * Rewrites every relative URL against the tree's `baseURL`.
 *
 * A content tree is written with relative paths - `assets/icon.png` - because that is what a maintainer can move
 * around and what a pull request can review. A published feed cannot contain them: AltStore resolves nothing, so a
 * relative URL reaches a device as a broken link. This is the step that turns one into the other, and a feed built
 * without it looks right in a diff and fails on a phone.
 */
export function resolveUrls(node: unknown, baseURL: string | undefined): unknown {
  if (baseURL === undefined) {
    return node
  }
  if (Array.isArray(node)) {
    return node.map((item) => resolveUrls(item, baseURL))
  }
  if (!isObject(node)) {
    return node
  }

  const resolved: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(node)) {
    if (URL_KEYS.has(key) && typeof value === 'string' && !isAbsolute(value)) {
      resolved[key] = new URL(value.replace(/^\.\//, ''), baseURL).href
    } else if (key === 'assetURLs' && isObject(value)) {
      resolved[key] = Object.fromEntries(
        Object.entries(value).map(([name, url]) => [
          name,
          typeof url === 'string' && !isAbsolute(url) ? new URL(url.replace(/^\.\//, ''), baseURL).href : url
        ])
      )
    } else if (key === 'screenshots') {
      resolved[key] = resolveUrls(value, baseURL)
    } else {
      resolved[key] = resolveUrls(value, baseURL)
    }
  }
  return resolved
}

export const OUTPUTS = {
  pal: { kind: 'pal', file: 'source.pal.json' },
  classic: { kind: 'ipa', file: 'source.json' }
} as const

export type OutputName = keyof typeof OUTPUTS

/**
 * The AltStore source object for one output.
 *
 * The two feeds are not the same content filtered differently for tidiness: a Classic client cannot install an ADP
 * and a PAL client cannot install an IPA, so an app with no version of the right kind must not appear at all.
 * `featuredApps` and news `appID` are then filtered to what actually survived, or the client shows a dead reference.
 */
export function buildOutput(tree: Tree, output: OutputName): Record<string, unknown> {
  const wanted = OUTPUTS[output].kind
  const baseURL = typeof tree.meta['baseURL'] === 'string' ? tree.meta['baseURL'] : undefined

  const apps: Record<string, unknown>[] = []
  for (const entry of settleKinds(appsOf(tree))) {
    const versions = entry.versions
      .filter((version) => versionKind(version) === wanted)
      .map((version) => orderKeys(omit(version, STRIP.version), KEY_ORDER.version))

    if (versions.length === 0) {
      continue
    }
    const resolved = resolveUrls({ ...omit(entry.data, STRIP.app), versions }, baseURL) as Record<string, unknown>
    apps.push(orderKeys(resolved, KEY_ORDER.app))
  }

  const sorted = apps.toSorted((a, b) =>
    String(a['name']).localeCompare(String(b['name']), 'en', { sensitivity: 'base' })
  )
  const present = new Set(sorted.map((app) => String(app['bundleIdentifier'])))

  const overrides = isObject(tree.meta['overrides']) ? tree.meta['overrides'][output] : undefined
  const meta = resolveUrls(
    { ...omit(tree.meta, STRIP.meta), ...(isObject(overrides) ? overrides : {}) },
    baseURL
  ) as Record<string, unknown>
  if (Array.isArray(meta['featuredApps'])) {
    meta['featuredApps'] = meta['featuredApps'].filter((id) => present.has(String(id)))
  }

  const news = tree.news
    .map((entry) =>
      orderKeys(resolveUrls(omit(entry.data, STRIP.news), baseURL) as Record<string, unknown>, KEY_ORDER.news)
    )
    .filter((item) => item['appID'] === undefined || present.has(String(item['appID'])))

  return orderKeys({ ...meta, apps: sorted, news }, KEY_ORDER.source)
}

/**
 * Fills a screenshot's width and height from the local file it came from.
 *
 * The validator requires both on iPad screenshots, and asking a maintainer to measure a PNG by hand is how they
 * end up wrong. Only the header is read, so a 4 MB screenshot costs a few dozen bytes rather than a decode. A
 * screenshot that already declares its size, or that points at somebody else's server, is left alone.
 */
export async function fillScreenshotDimensions(
  io: Io,
  feed: Record<string, unknown>,
  baseURL: string | undefined
): Promise<Record<string, unknown>> {
  const apps = Array.isArray(feed['apps']) ? feed['apps'] : []

  for (const app of apps) {
    if (!isObject(app) || !Array.isArray(app['screenshots'])) {
      continue
    }

    for (const shot of app['screenshots']) {
      if (!isObject(shot)) {
        continue
      }
      if (typeof shot['width'] === 'number' && typeof shot['height'] === 'number') {
        continue
      }

      const url = shot['imageURL'] ?? shot['url']
      if (typeof url !== 'string') {
        continue
      }

      // Only a file this source publishes can be measured; anything else lives on somebody else's server.
      const relative = localAssetPath(url, baseURL)
      if (relative === null) {
        continue
      }

      try {
        const size = imageSize(await io.fs.read(`${io.cwd}/${relative}`))
        if (size !== null) {
          shot['width'] = size.width
          shot['height'] = size.height
        }
      } catch {
        // Not readable here; the validator will say so if it matters.
      }
    }
  }

  return feed
}

/** The repository-relative path a URL points at, when it points at this source's own assets. */
export function localAssetPath(url: string, baseURL: string | undefined): string | null {
  const relative =
    baseURL !== undefined && url.startsWith(baseURL) ? url.slice(baseURL.length) : url.replace(/^\.\//, '')
  return /^(assets|public)\//.test(relative) ? relative : null
}
