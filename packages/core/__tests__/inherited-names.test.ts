import { afterEach, describe, expect, it } from 'vitest'
import { normalizeCategory } from '../src/categories.ts'
import { parseFeed } from '../src/parse.ts'
import { describeEntitlement, describePrivacyKey } from '../src/permissions.ts'

/** The names every object answers to without having them. A feed may use any of them as a key. */
const INHERITED = ['__proto__', 'constructor', 'prototype', 'toString', 'hasOwnProperty']

const before = Object.getOwnPropertyNames(Object.prototype)

afterEach(() => {
  // A failing case must not leave its text to the next one.
  for (const name of Object.getOwnPropertyNames(Object.prototype)) {
    if (!before.includes(name)) {
      Reflect.deleteProperty(Object.prototype, name)
    }
  }
})

const feed = (name: string, extra = '') => `{
  "name": "${name}",
  "identifier": "example.${name}",
  "apps": [{
    "bundleIdentifier": "example.${name}.app",
    "name": "${name} App",
    ${extra}
    "versions": [{ "version": "1.0", "date": "2026-09-01", "downloadURL": "https://x.example/a.ipa", "size": 1 }]
  }]
}`

describe('a feed whose keys are names that every object has', () => {
  it.each(INHERITED)('keeps the text under the locale %s to itself', (locale) => {
    const words = `"localizedSubtitles": { "${locale}": "Theirs" }, "localizedDescriptions": { "${locale}": "Theirs" },`
    const alone = parseFeed(feed('Clean'), { url: 'https://clean.example/apps.json' })

    const parsed = parseFeed(feed('Odd', words), { url: 'https://odd.example/apps.json' })

    expect(Object.getOwnPropertyNames(Object.prototype)).toEqual(before)
    expect(parseFeed(feed('Clean'), { url: 'https://clean.example/apps.json' })).toEqual(alone)
    expect(Object.entries(parsed.apps[0]?.localized ?? {})).toEqual([
      [locale, { subtitle: 'Theirs', description: 'Theirs' }]
    ])
  })

  it.each(INHERITED)('has no category, permission or privacy text for %s', (name) => {
    expect(normalizeCategory(name)).toBe('other')
    expect(describeEntitlement(name)).toMatchObject({ name, known: false })

    const described = describePrivacyKey(name, 'Why.')
    expect(described).toMatchObject({ description: 'Why.', icon: 'SquareLock02Icon' })
    // Its own name, put into words: "toString" reads "to String".
    expect(described.name.replaceAll(' ', '')).toBe(name)
  })
})
