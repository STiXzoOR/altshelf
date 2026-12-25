/**
 * `altshelf check-links` - probe every URL both built feeds contain.
 *
 * A dead icon or a dead download is invisible until somebody taps it, and a source is judged by whether its links
 * work. This is the cheap way to find out first.
 */
import { buildOutput, ContentError, loadTree, type OutputName, OUTPUTS } from '../content.ts'
import type { Command } from '../dispatcher.ts'
import { formatTable } from '../format.ts'
import { probe } from '../http.ts'
import { EXIT, type Io } from '../io.ts'
import { writeState } from '../state.ts'

const URL_KEYS = new Set(['iconURL', 'headerURL', 'website', 'patreonURL', 'downloadURL', 'imageURL', 'url'])

/** Every URL-bearing string in the document, with a JSON pointer to it. */
export interface FoundUrl {
  url: string
  /** A JSON pointer to where it was found, so a broken link can be located. */
  path: string
}

export function collectUrls(node: unknown, path = ''): FoundUrl[] {
  if (Array.isArray(node)) {
    return node.flatMap((item, index) => collectUrls(item, `${path}/${index}`))
  }
  if (typeof node !== 'object' || node === null) {
    return []
  }

  return Object.entries(node).flatMap(([key, value]: [string, unknown]) => {
    const at = `${path}/${key}`
    if (URL_KEYS.has(key) && typeof value === 'string') {
      return [{ url: value, path: at }]
    }
    if (key === 'assetURLs' && typeof value === 'object' && value !== null) {
      return Object.entries(value)
        .filter((pair): pair is [string, string] => typeof pair[1] === 'string')
        .map(([name, url]) => ({ url, path: `${at}/${name}` }))
    }
    return collectUrls(value, at)
  })
}

export const checkLinks: Command = {
  summary: 'probe every URL in both built feeds',

  async run(argv, io: Io) {
    const write = argv.includes('--write')

    let tree
    try {
      tree = await loadTree(io)
    } catch (error) {
      if (!(error instanceof ContentError)) {
        throw error
      }
      io.stderr(`${error.message}\n`)
      return EXIT.failed
    }

    // One probe per distinct URL: the same icon appears in both feeds and often in several apps.
    const targets = new Map<string, string>()
    for (const name of Object.keys(OUTPUTS) as OutputName[]) {
      for (const found of collectUrls(buildOutput(tree, name))) {
        if (!targets.has(found.url)) {
          targets.set(found.url, `${name}${found.path}`)
        }
      }
    }

    const results: { url: string; at: string; status: number | string }[] = []
    for (const [url, at] of targets) {
      try {
        results.push({ url, at, status: await probe(io, url) })
      } catch (error) {
        results.push({ url, at, status: error instanceof Error ? error.message : 'failed' })
      }
    }

    const broken = results.filter((result) => typeof result.status !== 'number' || result.status >= 400)

    io.stdout(`probed ${results.length} url${results.length === 1 ? '' : 's'}\n`)
    if (broken.length > 0) {
      io.stdout(formatTable([['status', 'where', 'url'], ...broken.map((r) => [String(r.status), r.at, r.url])]))
    }

    if (write) {
      io.stdout(`wrote ${await writeState(io, 'link-check', { checkedAt: io.now().toISOString(), results })}\n`)
    }

    return broken.length > 0 ? EXIT.failed : EXIT.ok
  }
}
