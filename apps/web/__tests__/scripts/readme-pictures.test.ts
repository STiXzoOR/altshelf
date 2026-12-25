import { afterEach, describe, expect, it } from 'vitest'
import {
  brokenPictures,
  MOST_BYTES,
  type PageFacts,
  README_FILES,
  readPage,
  stillLoading,
  weigh
} from '../../scripts/readme-pictures.ts'

interface Place {
  x: number
  y: number
}

const LOADED = { address: '/icon.png', isLoaded: true, isBroken: false }
const page = (facts: Partial<PageFacts>): PageFacts => ({ busy: [], pictures: [LOADED], ...facts })

describe('the pictures of the README', () => {
  it('are two of a desktop and four of an iPhone, each in light and dark', () => {
    const names = README_FILES.map((file) => file.name)

    expect(names.filter((name) => name.includes('desktop'))).toHaveLength(4)
    expect(names.filter((name) => name.includes('iphone'))).toHaveLength(8)
    expect(new Set(names).size).toBe(12)
    for (const name of names) {
      expect(name).toMatch(/^[a-z]+-(desktop|iphone)-(light|dark)\.webp$/)
    }
  })
})

describe('a page that still loads', () => {
  it('is one with a part that is busy', () => {
    expect(stillLoading(page({ busy: ['browse'] }))).toEqual(['browse'])
  })

  it('is one with a picture on its way', () => {
    expect(stillLoading(page({ pictures: [LOADED, { ...LOADED, address: '/late.png', isLoaded: false }] }))).toEqual([
      '/late.png'
    ])
  })

  it('is not one whose picture is broken: waiting would not help it', () => {
    expect(stillLoading(page({ pictures: [{ ...LOADED, isLoaded: false, isBroken: true }] }))).toEqual([])
  })

  it('is not one with everything there', () => {
    expect(stillLoading(page({}))).toEqual([])
  })
})

describe('a broken picture', () => {
  it('is named', () => {
    const pictures = [LOADED, { address: '/gone.png', isLoaded: false, isBroken: true }]

    expect(brokenPictures(page({ pictures }))).toEqual(['/gone.png'])
  })
})

describe('what a page says of itself', () => {
  afterEach(() => {
    document.body.replaceChildren()
  })

  /** jsdom lays nothing out and loads no picture, so a test says where one is and what came of it. */
  function put(tag: string, at: Place, facts: Record<string, unknown> = {}): HTMLElement {
    const element = document.createElement(tag)
    element.getBoundingClientRect = () => new DOMRect(at.x, at.y, 100, 100)
    for (const [name, value] of Object.entries(facts)) {
      Object.defineProperty(element, name, { value })
    }
    document.body.append(element)
    return element
  }
  const here = { x: 0, y: 0 }

  it('has the pictures on screen, and none below it or past its side', () => {
    put('img', here, { complete: true, naturalWidth: 64, currentSrc: '/here.png' })
    put('img', { x: 0, y: window.innerHeight }, { complete: false, naturalWidth: 0, currentSrc: '/below.png' })
    put('img', { x: window.innerWidth, y: 0 }, { complete: false, naturalWidth: 0, currentSrc: '/beside.png' })

    expect(readPage().pictures).toEqual([{ address: '/here.png', isLoaded: true, isBroken: false }])
  })

  it('calls a picture broken that ended with nothing in it', () => {
    const image = put('img', here, { complete: true, naturalWidth: 0, currentSrc: '/gone.png' })
    image.setAttribute('src', '/gone.png')

    expect(readPage().pictures).toEqual([{ address: '/gone.png', isLoaded: false, isBroken: true }])
  })

  it('calls a picture broken that the page has hidden as such', () => {
    const image = put('img', here, { complete: false, naturalWidth: 0, currentSrc: '/gone.png' })
    image.dataset['broken'] = ''

    expect(readPage().pictures[0]?.isBroken).toBe(true)
  })

  it('waits for a picture that has not been given its source yet', () => {
    const image = put('img', here, { complete: true, naturalWidth: 0, currentSrc: '' })
    image.dataset['src'] = '/deferred.png'

    expect(readPage().pictures).toEqual([{ address: '/deferred.png', isLoaded: false, isBroken: false }])
  })

  it.each([
    ['a part that says so', 'section', 'aria-busy', 'true'],
    ['a spinner', 'span', 'data-slot', 'spinner'],
    ['a skeleton', 'div', 'data-slot', 'skeleton']
  ])('is busy with %s', (_what, tag, name, value) => {
    put(tag, here).setAttribute(name, value)

    expect(readPage().busy).toHaveLength(1)
  })

  it('is not busy with a part that has finished, or one off the screen', () => {
    put('section', here).setAttribute('aria-busy', 'false')
    put('div', { x: 0, y: window.innerHeight }).setAttribute('data-slot', 'skeleton')

    expect(readPage().busy).toEqual([])
  })
})

describe('the weight of them all', () => {
  it('may reach the limit', () => {
    expect(weigh([{ name: 'a.webp', bytes: MOST_BYTES }])).toBe(MOST_BYTES)
  })

  it('may not pass it together, and the error says what each weighs', () => {
    const files = [
      { name: 'a.webp', bytes: MOST_BYTES - 1000 },
      { name: 'b.webp', bytes: 1001 }
    ]

    expect(() => weigh(files)).toThrow(/a\.webp.*b\.webp/s)
  })
})
