/**
 * The slice of GitHub's API a source maintainer needs: releases and their assets.
 *
 * A token is read from `Io.env`, never from `process.env`, so a test can set one without touching the process.
 */
import { fetchJson } from './http.ts'
import type { Io } from './io.ts'

export interface ReleaseAsset {
  name: string
  size: number
  url: string
}

export interface Release {
  tag: string
  name: string
  body: string
  publishedAt: string
  htmlURL: string
  prerelease: boolean
  assets: ReleaseAsset[]
}

interface RawRelease {
  tag_name: string
  name?: string | null
  body?: string | null
  published_at?: string | null
  created_at?: string | null
  html_url: string
  draft?: boolean
  prerelease?: boolean
  assets?: { name: string; size: number; browser_download_url: string }[]
}

const headers = (io: Io): Record<string, string> => {
  const token = io.env['GITHUB_TOKEN']
  return token === undefined || token === '' ? {} : { authorization: `Bearer ${token}` }
}

const normalize = (raw: RawRelease): Release => ({
  tag: raw.tag_name,
  name: raw.name ?? raw.tag_name,
  body: raw.body ?? '',
  publishedAt: raw.published_at ?? raw.created_at ?? '',
  htmlURL: raw.html_url,
  prerelease: raw.prerelease === true,
  assets: (raw.assets ?? []).map((asset) => ({ name: asset.name, size: asset.size, url: asset.browser_download_url }))
})

/** A glob is the whole string, so `*.ipa` does not accidentally match `notes.ipa.txt`. */
export function globToRegExp(glob: string): RegExp {
  const escaped = glob
    .split('*')
    .map((part) => part.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`))
    .join('.*')
  return new RegExp(`^${escaped}$`, 'i')
}

export async function fetchLatestRelease(
  io: Io,
  repo: string,
  options: { prerelease?: boolean; tag?: string } = {}
): Promise<Release> {
  if (options.tag !== undefined) {
    const url = `https://api.github.com/repos/${repo}/releases/tags/${encodeURIComponent(options.tag)}`
    return normalize(await fetchJson<RawRelease>(io, url, { headers: headers(io) }))
  }

  const list = await fetchJson<RawRelease[]>(io, `https://api.github.com/repos/${repo}/releases?per_page=30`, {
    headers: headers(io)
  })

  // A draft is not published and a prerelease is not stable; offering either as "latest" ships an unreleased build.
  const release = list.find(
    (entry) => entry.draft !== true && (options.prerelease === true || entry.prerelease !== true)
  )
  if (release === undefined) {
    throw new Error(`no ${options.prerelease === true ? '' : 'stable '}release found in ${repo}`)
  }
  return normalize(release)
}

export function matchAsset(assets: readonly ReleaseAsset[], glob = '*.ipa'): ReleaseAsset {
  const pattern = globToRegExp(glob)
  const found = assets.find((asset) => pattern.test(asset.name))
  if (found === undefined) {
    const have = assets.map((asset) => asset.name).join(', ')
    throw new Error(`no release asset matches "${glob}" (have: ${have === '' ? 'none' : have})`)
  }
  return found
}
