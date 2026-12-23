// @vitest-environment node
import { Renderer } from '@takumi-rs/core'
import { container } from '@takumi-rs/helpers'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { OgCard } from '@/modules/hub/og-card'
import { renderOgCard } from '@/modules/hub/og-image'

/**
 * A share card's pictures and its answer.
 *
 * The icons are strangers' files, so they come through the site's own image route, which asks only the hosts it was
 * told of and answers in a size it was asked for (`lib/image-hosts.ts`).
 */
const ICON = 'https://raw.githubusercontent.com/example/altsource/main/delta.png'
const OUTSIDE = 'https://cdn.example.invalid/clip.png'

const KEPT = 'public, s-maxage=31536000, stale-while-revalidate=86400'
const BRIEFLY = 'public, s-maxage=60'

const asked: URL[] = []
let answer: () => Response | Promise<Response>

const server = setupServer(
  http.all('*', (info) => {
    asked.push(new URL(info.request.url))
    return answer()
  })
)

let png: Uint8Array<ArrayBuffer>

beforeAll(async () => {
  server.listen({ onUnhandledFrame: 'error' })
  const red = container({ style: { width: 8, height: 8, backgroundColor: '#ff0000' } })
  png = new Uint8Array(await new Renderer({}).render(red, { width: 8, height: 8, format: 'png' }))
})

afterEach(() => {
  asked.length = 0
  vi.restoreAllMocks()
})

afterAll(() => {
  server.close()
})

const picture = () => new HttpResponse(png, { headers: { 'content-type': 'image/png' } })
const app = (url?: string): OgCard => ({
  shape: 'app',
  icon: { name: 'Delta', ...(url === undefined ? {} : { url }) },
  name: 'Delta'
})
const bytesOf = async (response: Response) => Buffer.from(await response.arrayBuffer()).toString('base64')

describe('an icon on a share card', () => {
  it('comes through the site’s own image route, at a size the route allows', async () => {
    answer = picture
    const response = await renderOgCard(app(ICON))

    expect(asked).toHaveLength(1)
    expect(`${asked[0]?.origin}${asked[0]?.pathname}`).toBe('https://altshelf.app/_next/image')
    expect(asked[0]?.searchParams.get('url')).toBe(ICON)
    expect(asked[0]?.searchParams.get('w')).toBe('384')
    expect(response.headers.get('cache-control')).toBe(KEPT)
    expect(await bytesOf(response)).not.toBe(await bytesOf(await renderOgCard(app())))
  })

  it('is smaller in a row', async () => {
    answer = picture
    await renderOgCard({ shape: 'list', title: 'Games', count: '2 apps', icons: [{ name: 'Delta', url: ICON }] })

    expect(asked[0]?.searchParams.get('w')).toBe('128')
  })

  it.each<[string, number, OgCard]>([
    ['a list', 8, { shape: 'list', title: 'Games', icons: [] }],
    ['a source', 5, { shape: 'source', icon: { name: 'STiX' }, name: 'STiX', trust: 'Developer', icons: [] }]
  ])('is asked for only if %s has room for it', async (_name, room, card) => {
    answer = picture
    const icons = Array.from({ length: 12 }, (_, index) => ({ name: 'Delta', url: `${ICON}?${index}` }))
    await renderOgCard({ ...card, icons } as OgCard)

    expect(asked).toHaveLength(room)
  })

  it('is not asked for from a host the route does not know, and that is not a failure', async () => {
    const response = await renderOgCard(app(OUTSIDE))

    expect(asked).toEqual([])
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe(KEPT)
  })

  it.each<[string, () => Response | Promise<Response>]>([
    ['is refused', () => new HttpResponse('no', { status: 404 })],
    ['cannot be reached', () => HttpResponse.error()],
    ['is a page and not a picture', () => HttpResponse.html('<p>gone</p>')],
    [
      'is far too large',
      () =>
        new HttpResponse(Buffer.concat([png, Buffer.alloc(3_000_000)]), { headers: { 'content-type': 'image/png' } })
    ]
  ])('that %s leaves the initial, and the card is kept for a minute only', async (_name, failure) => {
    answer = failure
    const response = await renderOgCard(app(ICON))

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe(BRIEFLY)
    expect(await bytesOf(response)).toBe(await bytesOf(await renderOgCard(app())))
  })
})

describe('a share card', () => {
  it('is a PNG', async () => {
    const response = await renderOgCard(app())

    expect(response.headers.get('content-type')).toBe('image/png')
    expect(
      Buffer.from(await response.arrayBuffer())
        .subarray(1, 4)
        .toString()
    ).toBe('PNG')
  })

  it('draws no box for letters the font lacks, and warns nobody', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const named = (name: string): OgCard => ({ shape: 'page', title: name, line: 'One line.' })

    expect(await bytesOf(await renderOgCard(named('Acrobat+🗿')))).toBe(
      await bytesOf(await renderOgCard(named('Acrobat')))
    )
    expect(warn).not.toHaveBeenCalled()
  })
})
