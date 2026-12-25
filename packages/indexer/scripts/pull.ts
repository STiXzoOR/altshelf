/**
 * The published snapshot, fetched (ADR 0044).
 *
 * A build downloads the catalogue rather than reading a database, and so does a clone: `pnpm snapshot:pull` is a
 * minute between checking out this repository and having a site with every source in it.
 *
 * A token is required while this repository is private — a release asset on a private repository answers 404 to an
 * anonymous request, which is what a build without `GH_TOKEN` sees. `gh auth token` provides one locally; Actions
 * has `github.token`; a deployment needs one in its environment until the repository is public.
 */
import { writeFileSync } from 'node:fs'
import { isAbsolute } from 'node:path'
import { upgradeSnapshot } from '@altshelf/db/snapshot/upgrade'
import { REPOSITORY } from '../src/github-app.ts'
import { publishedAsset, type ReleaseAsset } from '../src/published-asset.ts'
import { snapshotCredential } from '../src/snapshot-credential.ts'

const repository = process.env['ALTSHELF_REPOSITORY'] ?? REPOSITORY
const TAG = 'snapshot'
const ASSET = 'catalogue.db'

const path = process.env['ALTSHELF_SNAPSHOT']
if (path === undefined || path === '') {
  process.stderr.write('ALTSHELF_SNAPSHOT is not set\n')
  process.exit(1)
}
if (!isAbsolute(path)) {
  // pnpm runs this from the package, so a relative path would land in `packages/db` rather than where the caller
  // meant. Saying so beats writing the file somewhere nobody looks.
  process.stderr.write(`ALTSHELF_SNAPSHOT must be an absolute path; got "${path}"\n`)
  process.exit(1)
}

const token = await snapshotCredential(process.env)
const headers: Record<string, string> = { accept: 'application/vnd.github+json' }
if (token !== undefined && token !== '') {
  headers['authorization'] = `Bearer ${token}`
}

const release = await fetch(`https://api.github.com/repos/${repository}/releases/tags/${TAG}`, { headers })
if (!release.ok) {
  process.stderr.write(`no published snapshot: the release "${TAG}" answered ${release.status}\n`)
  process.exit(1)
}

const body = (await release.json()) as { assets: ReleaseAsset[] }
const asset = publishedAsset(body.assets, ASSET)
if (asset === undefined) {
  process.stderr.write(`the release "${TAG}" carries no ${ASSET} that was uploaded whole\n`)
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

// The run that wrote it may be older than this checkout, whose pages read columns it did not have.
upgradeSnapshot(path)

process.stdout.write(`pulled ${ASSET} (${Math.round(bytes.length / 1024)} KB) to ${path}\n`)
