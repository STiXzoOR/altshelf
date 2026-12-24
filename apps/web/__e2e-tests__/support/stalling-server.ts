import { createServer, request } from 'node:http'
import type { AddressInfo } from 'node:net'

export interface StallingServer {
  url: string
  /** From here on, no request for the page is answered, and none is refused. */
  stall: (pathname: string) => void
  /** Every address that was asked for, in order. */
  asked: readonly string[]
  close: () => Promise<void>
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
  const server = createServer((incoming, outgoing) => {
    asked.push(incoming.url ?? '/')
    if (silent.has(new URL(incoming.url ?? '/', site).pathname)) {
      return
    }
    const onward = request(
      {
        host: target.hostname,
        port: target.port,
        path: incoming.url,
        method: incoming.method,
        headers: incoming.headers
      },
      (answer) => {
        outgoing.writeHead(answer.statusCode ?? 502, answer.headers)
        answer.pipe(outgoing)
      }
    )
    onward.on('error', () => outgoing.destroy())
    incoming.pipe(onward)
  })
  await new Promise<void>((resolve) => {
    server.listen(0, 'localhost', resolve)
  })

  return {
    url: `http://localhost:${(server.address() as AddressInfo).port}`,
    stall: (pathname) => {
      silent.add(pathname)
    },
    asked,
    close: () =>
      new Promise((resolve) => {
        server.close(() => resolve())
        server.closeAllConnections()
      })
  }
}
