/**
 * A mocked GitHub and one fresh feed, preloaded into the server the end-to-end suite starts.
 *
 * Playwright drives a browser and cannot intercept what the server itself fetches, and the submit action fetches
 * twice: the stranger's feed through the indexer's fetcher, and GitHub through the App client. Loading this file
 * with `node --import` before Next starts patches the process's `fetch` with MSW, so both go to the handlers
 * below and no socket leaves the machine — the same way the unit tests mock HTTP, and never by replacing `fetch`
 * by hand.
 *
 * The feed lives at `example.com`, a host that really resolves, because the fetcher's DNS guard runs before the
 * request and is not mocked. Everything else passes through untouched, which is what lets the server reach its
 * database.
 */
import { http, HttpResponse, passthrough } from 'msw'
import { setupServer } from 'msw/node'

const GITHUB = 'https://api.github.com'

const feed = {
  name: 'End-to-end Example',
  identifier: 'com.example.e2e',
  apps: [
    {
      name: 'Example App',
      bundleIdentifier: 'com.example.e2e.app',
      developerName: 'Example',
      version: '1.0',
      versionDate: '2026-01-01',
      downloadURL: 'https://example.com/example.ipa',
      localizedDescription: 'An app that exists only for this suite.',
      iconURL: 'https://example.com/icon.png',
      size: 1
    }
  ]
}

let pullNumber = 100

const server = setupServer(
  http.get('https://example.com/e2e-source.json', () => HttpResponse.json(feed)),

  http.post(`${GITHUB}/app/installations/:id/access_tokens`, () =>
    HttpResponse.json({ token: 'ghs_e2e', expires_at: new Date(Date.now() + 3_600_000).toISOString() })
  ),
  http.get(`${GITHUB}/repos/:owner/:repo`, () => HttpResponse.json({ default_branch: 'main' })),
  http.get(`${GITHUB}/repos/:owner/:repo/branches/:branch`, () =>
    HttpResponse.json({ commit: { sha: 'a'.repeat(40), commit: { tree: { sha: 'b'.repeat(40) } } } })
  ),
  http.get(`${GITHUB}/repos/:owner/:repo/git/ref/*`, () => HttpResponse.json({ object: { sha: 'a'.repeat(40) } })),
  http.get(`${GITHUB}/repos/:owner/:repo/git/commits/:sha`, () =>
    HttpResponse.json({ sha: 'a'.repeat(40), tree: { sha: 'b'.repeat(40) } })
  ),
  http.post(`${GITHUB}/repos/:owner/:repo/git/blobs`, () => HttpResponse.json({ sha: 'c'.repeat(40) })),
  http.post(`${GITHUB}/repos/:owner/:repo/git/trees`, () => HttpResponse.json({ sha: 'd'.repeat(40) })),
  http.post(`${GITHUB}/repos/:owner/:repo/git/commits`, () => HttpResponse.json({ sha: 'e'.repeat(40) })),
  http.post(`${GITHUB}/repos/:owner/:repo/git/refs`, () => HttpResponse.json({ ref: 'refs/heads/x' }, { status: 201 })),
  http.patch(`${GITHUB}/repos/:owner/:repo/git/refs/*`, () => HttpResponse.json({ ref: 'refs/heads/x' })),
  http.get(`${GITHUB}/repos/:owner/:repo/pulls`, () => HttpResponse.json([])),
  http.post(`${GITHUB}/repos/:owner/:repo/pulls`, () => {
    pullNumber += 1
    return HttpResponse.json(
      { number: pullNumber, html_url: `https://github.com/STiXzoOR/altshelf/pull/${pullNumber}` },
      { status: 201 }
    )
  }),
  http.patch(`${GITHUB}/repos/:owner/:repo/pulls/:number`, ({ params }) =>
    HttpResponse.json({
      number: Number(params.number),
      html_url: `https://github.com/STiXzoOR/altshelf/pull/${String(params.number)}`
    })
  ),
  http.put(`${GITHUB}/repos/:owner/:repo/issues/:number/labels`, () => HttpResponse.json([])),
  http.get(`${GITHUB}/repos/:owner/:repo/issues`, () => HttpResponse.json([])),

  http.all('*', () => passthrough())
)

server.listen({ onUnhandledRequest: 'bypass' })
