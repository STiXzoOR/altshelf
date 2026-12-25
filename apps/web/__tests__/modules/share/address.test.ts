import { describe, expect, it } from 'vitest'
import { sharedAddress, sharedSource } from '@/modules/share/address'

describe('the address in what was shared', () => {
  it.each([
    ['its own field', { url: 'https://example.com/apps.json' }, 'https://example.com/apps.json'],
    ['the text, where Android puts it', { text: 'https://example.com/apps.json' }, 'https://example.com/apps.json'],
    [
      'a sentence',
      { text: 'Look at this: https://example.com/apps.json, it is good.' },
      'https://example.com/apps.json'
    ],
    ['the title, last', { title: 'https://example.com/a', text: 'https://example.com/b' }, 'https://example.com/b'],
    [
      'a link that adds a source',
      { url: 'altstore://source?url=https://example.com/apps.json' },
      'https://example.com/apps.json'
    ],
    [
      'the same, escaped',
      { text: 'sidestore://source?url=https%3A%2F%2Fexample.com%2Fapps.json' },
      'https://example.com/apps.json'
    ]
  ])('is found in %s', (_where, shared, address) => {
    expect(sharedAddress(shared)?.href).toBe(address)
  })

  it.each([
    {},
    { text: 'Hello' },
    { url: 'http://example.com/apps.json' },
    { url: 'javascript:alert(1)' },
    { text: 'https://' }
  ])('is not made up from %o', (shared) => {
    expect(sharedAddress(shared)).toBeUndefined()
  })
})

describe('a very long text', () => {
  it('is read as quickly as any, and an address of no sensible length is none', () => {
    const start = performance.now()

    expect(sharedAddress({ text: `https://example.com/${'.'.repeat(50_000)}a` })).toBeUndefined()
    expect(sharedAddress({ text: `${'.'.repeat(50_000)} https://example.com/apps.json` })?.href).toBe(
      'https://example.com/apps.json'
    )
    expect(performance.now() - start).toBeLessThan(1000)
  })
})

describe('where a shared address leads', () => {
  const SOURCES = { 'example.com/apps.json': 'example' }
  const lead = (address: string) => sharedSource(new URL(address), SOURCES)

  it('is the source with that feed, however the address is written', () => {
    expect(lead('https://example.com/apps.json')).toBe('/sources/example')
    expect(lead('https://www.Example.com//apps.json/?from=chat#top')).toBe('/sources/example')
  })

  it('is nowhere for one AltShelf does not have, and for a word every object knows', () => {
    expect(lead('https://example.com/other.json')).toBeUndefined()
    expect(lead('https://constructor/')).toBeUndefined()
  })
})
