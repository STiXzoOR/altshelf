/**
 * The published snapshot, fetched (ADR 0044).
 *
 * A build downloads the catalogue rather than reading a database, and so does a clone: `pnpm snapshot:pull` is a
 * minute between checking out this repository and having a site with every source in it. The release is public,
 * so no token is needed to read it; `GH_TOKEN` is used when one is present, which is what a private checkout and
 * a rate-limited runner want.
 */
import { writeFileSync } from 'node:fs'

const REPOSITORY = process.env['ALTSHELF_REPOSITORY'] ?? 'STiXzoOR/altshelf'
const TAG = 'snapshot'
const ASSET = 'catalogue.db'

const path = process.env['ALTSHELF_SNAPSHOT']
if (path === undefined || path === '') {
  process.stderr.write('ALTSHELF_SNAPSHOT is not set\n')
  process.exit(1)
}

const token = process.env['GH_TOKEN'] ?? process.env['GITHUB_TOKEN']
const headers: Record<string, string> = { accept: 'application/vnd.github+json' }
if (token !== undefined && token !== '') {
  headers['authorization'] = `Bearer ${token}`
}

const release = await fetch(`https://api.github.com/repos/${REPOSITORY}/releases/tags/${TAG}`, { headers })
if (!release.ok) {
  process.stderr.write(`no published snapshot: the release "${TAG}" answered ${release.status}\n`)
  process.exit(1)
}

const body = (await release.json()) as { assets: { name: string; url: string }[] }
const asset = body.assets.find((entry) => entry.name === ASSET)
if (asset === undefined) {
  process.stderr.write(`the release "${TAG}" carries no ${ASSET}\n`)
  process.exit(1)
}

// `accept: application/octet-stream` is what turns the asset's API URL into its bytes rather than its metadata.
const download = await fetch(asset.url, { headers: { ...headers, accept: 'application/octet-stream' } })
if (!download.ok) {
  process.stderr.write(`the snapshot could not be downloaded: ${download.status}\n`)
  process.exit(1)
}

const bytes = Buffer.from(await download.arrayBuffer())
writeFileSync(path, bytes)

process.stdout.write(`pulled ${ASSET} (${Math.round(bytes.length / 1024)} KB) to ${path}\n`)
