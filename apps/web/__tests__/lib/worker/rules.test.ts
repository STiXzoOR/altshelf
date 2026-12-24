import { describe, expect, it } from 'vitest'
import { addressOf, assetKey, assetsOf, deploymentOf, isAsset, isPage, mayKeep } from '@/lib/worker/rules'

const at = (path: string) => new URL(path, 'https://altshelf.app')

describe('the addresses a page is kept for', () => {
  it.each([
    '/',
    '/de',
    '/apps?category=games',
    '/sources?trust=official&page=2',
    '/apps/com.rileytestut.Delta',
    '/de/sources/stix/news',
    // Only the flow itself: a source may be called that.
    '/sources/submit',
    '/sources/share'
  ])('%s', (path) => {
    expect(isPage(at(path))).toBe(true)
  })

  it.each([
    '/api/v1/search?q=delta',
    '/api/health',
    // What a reader looked for is on their device where they can clear it, and nowhere else.
    '/apps?q=delta',
    '/de/apps?category=games&q=delta',
    '/apps?q=',
    '/submit',
    '/de/submit',
    // It reads the link that was shared once, so a second copy of it finds none.
    '/share',
    '/de/share',
    '/sources?submit=true',
    '/de/sources?page=2&submit=true',
    '/_next/static/chunks/a.js',
    '/_vercel/insights/view',
    '/serwist/sw.js'
  ])('not %s', (path) => {
    expect(isPage(at(path))).toBe(false)
  })
})

describe('the answers that are kept', () => {
  const answer = (init: ResponseInit = {}, over: Partial<Response> = {}): Response => {
    const response = new Response('<!DOCTYPE html>', {
      headers: { 'content-type': 'text/html; charset=utf-8' },
      ...init
    })
    for (const [key, value] of Object.entries({ type: 'basic', ...over })) {
      Object.defineProperty(response, key, { value })
    }
    return response
  }

  it('a document that went well', () => {
    expect(mayKeep(answer())).toBe(true)
  })

  it.each([404, 429, 500, 503])('never a %i', (status) => {
    expect(mayKeep(answer({ status }))).toBe(false)
  })

  it('never one that was redirected, which a browser refuses for a navigation', () => {
    expect(mayKeep(answer({}, { redirected: true }))).toBe(false)
  })

  it('never another origin’s, nor one it cannot see into', () => {
    expect(mayKeep(answer({}, { type: 'cors' }))).toBe(false)
    expect(mayKeep(answer({}, { type: 'opaque' }))).toBe(false)
    expect(mayKeep(answer({}, { type: 'opaqueredirect' }))).toBe(false)
  })

  it('never what the router asked for, which is no page a browser can open', () => {
    expect(mayKeep(answer({ headers: { 'content-type': 'text/x-component' } }))).toBe(false)
    expect(mayKeep(answer({ headers: {} }))).toBe(false)
  })
})

describe('the files a page cannot be shown without', () => {
  const HTML = `<html><head>
    <link rel="stylesheet" href="/_next/static/chunks/a.css?dpl=run-1" data-precedence="next"/>
    <link rel="preload" as="script" href="/_next/static/chunks/b.js?dpl=run-1"/>
    <script src="/_next/static/chunks/b.js?dpl=run-1" async=""></script>
    <link rel="icon" href="/favicon.ico"/><link rel="preload" as="image" imageSrcSet="/_next/image?url=x"/>
    <script src="https://elsewhere.example/_next/static/chunks/c.js"></script>
    </head><body><a href="/apps">Apps</a><script>self.__next_f.push([1,"/_next/static/chunks/lazy.js"])</script></body></html>`

  it('are the scripts and the styles its document names, once each and as it names them', () => {
    // The browser has them under that address already. Without the deployment they would be downloaded again, or asked
    // of a deployment that never had them.
    expect(assetsOf(HTML)).toEqual(['/_next/static/chunks/a.css?dpl=run-1', '/_next/static/chunks/b.js?dpl=run-1'])
  })

  it('are kept under their name alone, which their content decides', () => {
    expect(assetKey('https://altshelf.app/_next/static/chunks/a.js?dpl=run-2')).toBe(
      'https://altshelf.app/_next/static/chunks/a.js'
    )
  })

  it('are known by their folder', () => {
    expect(isAsset(at('/_next/static/media/a.woff2'))).toBe(true)
    expect(isAsset(at('/_next/image?url=x'))).toBe(false)
  })
})

it('the page the router asks for is the address without its own mark', () => {
  expect(addressOf('https://altshelf.app/apps?q=delta&_rsc=1a2b3')).toBe('https://altshelf.app/apps?q=delta')
  expect(addressOf('https://altshelf.app/?_rsc=1a2b3')).toBe('https://altshelf.app/')
})

describe('the deployment of a page', () => {
  it('is what the document says of itself, and not what is written in it', () => {
    expect(
      deploymentOf('<!DOCTYPE html><html lang="en-GB" data-dpl-id="run-1" class="a"><p data-dpl-id="run-2">')
    ).toBe('run-1')
  })

  it('is nothing where the document says nothing', () => {
    expect(deploymentOf('<html lang="en-GB"><p data-dpl-id="run-2">')).toBe('')
  })
})

describe('the page a request is about', () => {
  it('is its address without the router’s mark, and without the place on it', () => {
    expect(addressOf('https://altshelf.app/apps?page=2&_rsc=1a2b#main')).toBe('https://altshelf.app/apps?page=2')
  })
})
