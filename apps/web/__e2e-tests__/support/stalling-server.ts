import { createServer, type IncomingMessage, request, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { text } from 'node:stream/consumers'

interface DeployOptions {
  /** A script that the pages of this deployment name, and none before did. */
  script?: string
}

export interface StallingServer {
  url: string
  /** From here on, no request for the page is answered, and none is refused. */
  stall: (pathname: string) => void
  /** Answers an address with an error from here on. */
  refuse: (pathname: string) => void
  /** Breaks off every request for an address from here on, as a network does that has only just come back. */
  hangUp: (pathname: string) => void
  /** Answers an address from here on with the beginning of what it has, and no more. */
  breakOff: (pathname: string) => void
  /** The documents a browser asked for, each once for every time a reader's page was loaded. */
  documents: string[]
  /** Answers what was left waiting, and everything after it, and breaks off and refuses nothing any more. */
  resume: () => void
  /** From here on the site is another deployment, of another version of itself. */
  deploy: (name: string, options?: DeployOptions) => void
  /** Every address that was asked for, in order. */
  asked: readonly string[]
  close: () => Promise<void>
}

/** The version of the site that is being tested, as its worker names it. */
async function revisionOf(site: URL): Promise<string> {
  const worker = await (await fetch(new URL('/serwist/sw.js', site))).text()
  const revision = /revision:\s*"([^"]+)"|"revision":\s*"([^"]+)"/.exec(worker)
  if (revision === null) {
    throw new Error('the worker names no version')
  }

  return revision[1] ?? revision[2] ?? ''
}

/**
 * The site through a connection that can stop answering, as a train in a tunnel does.
 *
 * Playwright's own routes do not see the request a browser sends for a page while it wakes the service worker, so the
 * silence has to be on the other side of the socket.
 */
export async function stallingServer(site: string): Promise<StallingServer> {
  const target = new URL(site)
  const silent = new Set<string>()
  const asked: string[] = []
  const documents: string[] = []
  const refused = new Set<string>()
  const broken = new Set<string>()
  const cut = new Set<string>()
  let script: string | undefined
  let waiting: (() => void)[] = []
  let deployment: string | undefined
  const revision = await revisionOf(target)

  /** A document and the worker as the next deployment has them. The second mark is for a test: Next takes the first away. The scripts are the same files under another name. */
  const asDeployed = (body: string, name: string): string =>
    body
      .replaceAll(revision, `${name}-version`)
      .replaceAll(/([?&]dpl=)[\w-]+/g, `$1${name}`)
      .replace(
        /^(<!DOCTYPE html>)?<html([^>]*?)(?: data-dpl-id="[^"]*")?(?=[ >])/,
        `$1<html$2 data-dpl-id="${name}" data-deployed="${name}"`
      )
      .replace('</head>', script === undefined ? '</head>' : `<script async src="${script}"></script></head>`)

  const server = createServer((incoming, outgoing) => {
    asked.push(incoming.url ?? '/')
    if (incoming.headers['sec-fetch-dest'] === 'document') {
      documents.push(incoming.url ?? '/')
    }
    if (broken.has(new URL(incoming.url ?? '/', site).pathname)) {
      incoming.socket.destroy()
      return
    }
    if (new URL(incoming.url ?? '/', site).pathname === script) {
      outgoing.writeHead(200, { 'content-type': 'text/javascript' }).end()
      return
    }
    if (refused.has(new URL(incoming.url ?? '/', site).pathname)) {
      outgoing.writeHead(503).end()
      return
    }
    if (silent.has(new URL(incoming.url ?? '/', site).pathname)) {
      waiting.push(() => pass(incoming, outgoing))
      return
    }
    pass(incoming, outgoing)
  })

  function pass(incoming: IncomingMessage, outgoing: ServerResponse): void {
    const isCut = cut.has(new URL(incoming.url ?? '/', site).pathname)
    const { 'if-none-match': _, 'if-modified-since': _since, ...unconditional } = incoming.headers
    const onward = request(
      {
        host: target.hostname,
        port: target.port,
        path: incoming.url,
        method: incoming.method,
        // Not packed, so that it can be written over, and never "as you have it": that one is of the deployment before.
        headers: { ...unconditional, 'accept-encoding': 'identity' }
      },
      (answer) => {
        const name = deployment
        const isWritten =
          /^text\/html/.test(answer.headers['content-type'] ?? '') ||
          incoming.url?.startsWith('/serwist/sw.js') === true
        if (name === undefined || !isWritten) {
          outgoing.writeHead(answer.statusCode ?? 502, answer.headers)
          answer.pipe(outgoing)
          return
        }
        void text(answer).then((body) => {
          const { 'content-length': _length, etag: _tag, ...headers } = answer.headers
          outgoing.writeHead(answer.statusCode ?? 502, headers)
          const written = asDeployed(body, name)
          if (isCut) {
            outgoing.write(written.slice(0, written.length / 2), () => outgoing.destroy())
            return
          }
          outgoing.end(written)
        })
      }
    )
    onward.on('error', () => outgoing.destroy())
    incoming.pipe(onward)
  }
  await new Promise<void>((resolve) => {
    server.listen(0, 'localhost', resolve)
  })

  return {
    url: `http://localhost:${(server.address() as AddressInfo).port}`,
    stall: (pathname) => {
      silent.add(pathname)
    },
    refuse: (pathname) => {
      refused.add(pathname)
    },
    hangUp: (pathname) => {
      broken.add(pathname)
    },
    breakOff: (pathname) => {
      cut.add(pathname)
    },
    documents,
    resume: () => {
      broken.clear()
      cut.clear()
      refused.clear()
      silent.clear()
      const answers = waiting
      waiting = []
      for (const answer of answers) {
        answer()
      }
    },
    deploy: (name, options) => {
      deployment = name
      script = options?.script
    },
    asked,
    close: () =>
      new Promise((resolve) => {
        server.close(() => resolve())
        server.closeAllConnections()
      })
  }
}
