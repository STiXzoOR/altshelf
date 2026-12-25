// @vitest-environment node
import { Renderer } from '@takumi-rs/core'
import { container } from '@takumi-rs/helpers'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { OgCard } from '@/modules/hub/og-card'
import { renderCard, renderOgCard } from '@/modules/hub/og-image'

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

/** A picture with something in it on every row, so that half of the file is not half of the picture. */
async function drawn(side: number, format: 'png' | 'webp' = 'png', background = 'linear-gradient(#ff0000, #0000ff)') {
  const square = container({ style: { width: side, height: side, backgroundImage: background } })

  return new Uint8Array(await new Renderer({}).render(square, { width: side, height: side, format }))
}

let png: Uint8Array<ArrayBuffer>

beforeAll(async () => {
  server.listen({ onUnhandledFrame: 'error' })
  png = await drawn(64)
})

afterEach(() => {
  asked.length = 0
  server.resetHandlers()
  vi.restoreAllMocks()
})

afterAll(() => {
  server.close()
})

const picture = () => new HttpResponse(png, { headers: { 'content-type': 'image/png' } })
type AppCard = Extract<OgCard, { shape: 'app' }>
const app = (url?: string): AppCard => ({
  shape: 'app',
  icon: { name: 'Delta', ...(url === undefined ? {} : { url }) },
  name: 'Delta',
  nameless: 'An app on AltShelf'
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
    [
      'a source',
      5,
      { shape: 'source', icon: { name: 'STiX' }, name: 'STiX', nameless: 'A source', trust: 'Developer', icons: [] }
    ]
  ])('is asked for only if %s has room for it', async (_name, room, card) => {
    answer = picture
    const icons = Array.from({ length: 12 }, (_, index) => ({
      name: 'Delta',
      url: ICON.replace('delta', `delta${index}`)
    }))
    await renderOgCard({ ...card, icons } as OgCard)

    expect(asked).toHaveLength(room)
  })

  it('that does not come leaves its place on a shelf to the next one, and the card is whole', async () => {
    const icons = Array.from({ length: 12 }, (_, index) => ({
      name: `App ${index}`,
      url: ICON.replace('delta', `delta${index}`)
    }))
    const list = (some: typeof icons): OgCard => ({ shape: 'list', title: 'Games', icons: some })
    answer = picture
    const whole = await bytesOf(await renderOgCard(list(icons)))
    server.use(
      http.get('https://altshelf.app/_next/image', (info) =>
        /delta[02]\.png$/.test(new URL(info.request.url).searchParams.get('url') ?? '')
          ? new HttpResponse(null, { status: 403 })
          : picture()
      )
    )
    const response = await renderOgCard(list(icons))

    expect(response.headers.get('cache-control')).toBe(KEPT)
    expect(await bytesOf(response)).toBe(whole)
  })

  it('that does not come stays on the shelf as its letter where there is no other', async () => {
    answer = () => new HttpResponse(null, { status: 403 })
    const icons = [{ name: 'Delta', url: ICON }]
    const response = await renderOgCard({ shape: 'list', title: 'Games', icons })

    expect(response.headers.get('cache-control')).toBe(BRIEFLY)
    expect(asked).toHaveLength(1)
    expect(await bytesOf(response)).not.toBe(
      await bytesOf(await renderOgCard({ shape: 'list', title: 'Games', icons: [] }))
    )
  })

  it('is not asked for from a host the route does not know, and that is not a failure', async () => {
    const response = await renderOgCard(app(OUTSIDE))

    expect(asked).toEqual([])
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe(KEPT)
  })

  it('is not asked for when the renderer could not read it, and that is not a failure either', async () => {
    for (const name of ['delta.svg', 'delta.GIF']) {
      const response = await renderOgCard(app(ICON.replace('delta.png', name)))

      expect(response.headers.get('cache-control')).toBe(KEPT)
    }
    expect(asked).toEqual([])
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

  // The image route passes a file on untouched when it cannot read it, so a good beginning proves nothing.
  it.each<[string, () => Promise<Uint8Array>]>([
    ['is a PNG cut short', async () => (await drawn(64)).slice(0, 200)],
    ['is a WebP cut short', async () => (await drawn(64, 'webp')).slice(0, 40)],
    ['is a PNG’s signature alone', async () => (await drawn(64)).slice(0, 8)],
    ['is a WebP’s signature alone', async () => (await drawn(64, 'webp')).slice(0, 12)],
    ['is one pixel', () => drawn(1)],
    ['is larger than any icon', () => drawn(2100)],
    ['has nothing on it', () => drawn(64, 'png', 'linear-gradient(transparent, transparent)')]
  ])('that %s is no picture, and leaves the initial as well', async (_name, file) => {
    const body = await file()
    answer = () => new HttpResponse(new Uint8Array(body), { headers: { 'content-type': 'image/png' } })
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

  it.each([
    ['Vietnamese', 'Tiệm Phở Của Anh Hải', 'Tiem Pho Cua Anh Hai'],
    ['Cyrillic', 'Магазин Привіт', 'An app on AltShelf'],
    ['Polish', 'Łódź', 'Lódz']
  ])('draws %s letters, which the renderer’s own font lacks', async (_name, name, otherwise) => {
    const drawnAs = async (words: string) =>
      bytesOf(await renderOgCard({ ...app(), name: words, icon: { name: 'Delta' } }))

    expect(await drawnAs(name)).not.toBe(await drawnAs(otherwise))
    expect(await drawnAs(name)).not.toBe(await drawnAs('An app on AltShelf'))
  })

  it('has the site’s words for a name in letters no font here has', async () => {
    const named = async (name: string) => bytesOf(await renderOgCard({ ...app(), name, icon: { name: 'Delta' } }))

    expect(await named('轻松签源')).toBe(await named('An app on AltShelf'))
  })
})

/** No card has holes: one whose own words the fonts cannot draw is the English picture. */
describe('a card in a language', () => {
  const ENGLISH: OgCard = { shape: 'page', title: 'Apps', line: 'Every app from every source.' }
  const pictureOf = async (inTheirs: OgCard, inEnglish: OgCard = ENGLISH) =>
    bytesOf(await renderCard('el', async (locale) => (locale === 'el' ? inTheirs : inEnglish)))

  it.each([
    ['its title', { ...ENGLISH, title: '你好' }],
    ['its line', { ...ENGLISH, line: '你好' }],
    ['one word of its line', { ...ENGLISH, line: 'Apps 你好' }]
  ])('is the English one where the fonts lack the letters of %s', async (_what, card) => {
    expect(await pictureOf(card)).toBe(await bytesOf(await renderOgCard(ENGLISH)))
  })

  it('is its own where they have them, accents and all', async () => {
    const card: OgCard = { shape: 'page', title: 'Aplicações', line: 'Übersicht, œuvre, señal, ça « là » ¿qué?' }

    expect(await pictureOf(card)).toBe(await bytesOf(await renderOgCard(card)))
    expect(await pictureOf(card)).not.toBe(await bytesOf(await renderOgCard(ENGLISH)))
  })

  it('is Greek for a Greek reader', async () => {
    const card: OgCard = { shape: 'page', title: 'Εφαρμογές', line: 'Όλες οι «εφαρμογές», από κάθε πηγή · 12.' }

    expect(await pictureOf(card)).toBe(await bytesOf(await renderOgCard(card)))
    expect(await pictureOf(card)).not.toBe(await bytesOf(await renderOgCard(ENGLISH)))
  })

  it('is its own where only a publisher’s name cannot be drawn, for which it has words', async () => {
    const story = (title: string, line: string): OgCard => ({
      shape: 'page',
      title: '轻松签源',
      nameless: title,
      line: { name: '轻松', words: `${line} 轻松`, nameless: line }
    })
    const theirs = story('Neuigkeiten', 'Aus dieser Quelle')

    expect(await pictureOf(theirs, story('News', 'From this source'))).toBe(await bytesOf(await renderOgCard(theirs)))
  })

  it('is the English one where the words that stand in for such a name cannot be drawn either', async () => {
    const card = (nameless: string): OgCard => ({ ...app(), name: '轻松', nameless })

    expect(await pictureOf(card('你好'), card('An app on AltShelf'))).toBe(
      await bytesOf(await renderOgCard(card('An app on AltShelf')))
    )
  })

  it('is not found where its page is not', async () => {
    await expect(renderCard('de', async () => null)).rejects.toMatchObject({
      digest: expect.stringContaining('404')
    })
  })
})
