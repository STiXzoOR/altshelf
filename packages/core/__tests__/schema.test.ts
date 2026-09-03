import { describe, expect, it } from 'vitest'
import { appSchema, newsSchema, screenshotSchema, sourceSchema, versionSchema } from '../src/schema.ts'

const version = {
  version: '1.0',
  date: '2026-09-02T00:00:00.000Z',
  downloadURL: 'https://example.com/a.ipa',
  size: 1024
}

describe('the canonical shape', () => {
  it('accepts a minimal source', () => {
    expect(sourceSchema.parse({ id: 'example.com', name: 'Example' })).toMatchObject({ id: 'example.com' })
  })

  it('requires a source to carry an id and a name', () => {
    expect(() => sourceSchema.parse({ name: 'Example' })).toThrow()
    expect(() => sourceSchema.parse({ id: 'example.com' })).toThrow()
  })

  it('requires a version to carry a version string, a date, a download URL and a size', () => {
    for (const missing of ['version', 'date', 'downloadURL', 'size']) {
      const partial = { ...version, [missing]: undefined }
      expect(() => versionSchema.parse(partial), missing).toThrow()
    }
  })

  // Dates are ISO strings, not Date objects: the shape is serialised into the database, the public API and the
  // cache, and a Date would survive none of those round trips unchanged.
  it('holds dates as ISO strings', () => {
    expect(versionSchema.parse(version).date).toBe('2026-09-02T00:00:00.000Z')
    expect(() => versionSchema.parse({ ...version, date: new Date() })).toThrow()
    expect(() => versionSchema.parse({ ...version, date: '2026-09-02' })).toThrow()
  })

  it('requires size to be a non-negative integer number of bytes', () => {
    expect(() => versionSchema.parse({ ...version, size: '1024' })).toThrow()
    expect(() => versionSchema.parse({ ...version, size: 10.5 })).toThrow()
    expect(() => versionSchema.parse({ ...version, size: -1 })).toThrow()
  })

  it('holds a screenshot as an object with a device and a URL', () => {
    expect(screenshotSchema.parse({ device: 'iphone', url: 'https://example.com/1.png' })).toMatchObject({
      device: 'iphone'
    })
    expect(() => screenshotSchema.parse('https://example.com/1.png')).toThrow()
    expect(() => screenshotSchema.parse({ device: 'watch', url: 'https://example.com/1.png' })).toThrow()
  })

  it('requires an app to carry a bundle identifier, a name and a category', () => {
    expect(appSchema.parse({ bundleIdentifier: 'com.example.app', name: 'Example', category: 'games' })).toMatchObject({
      bundleIdentifier: 'com.example.app'
    })
    expect(() => appSchema.parse({ name: 'Example', category: 'games' })).toThrow()
  })

  it('defaults an app with no versions to an empty list rather than undefined', () => {
    expect(appSchema.parse({ bundleIdentifier: 'com.example.app', name: 'E', category: 'other' }).versions).toEqual([])
  })

  it('keeps undocumented localisation in a bag rather than dropping it', () => {
    const app = appSchema.parse({
      bundleIdentifier: 'com.example.app',
      name: 'Example',
      category: 'other',
      localized: { en: { description: 'hello' } }
    })
    expect(app.localized?.['en']?.['description']).toBe('hello')
  })

  it('requires news to carry an identifier, a title and a date', () => {
    expect(newsSchema.parse({ identifier: 'n1', title: 'Hello', date: '2026-09-02T00:00:00.000Z' })).toMatchObject({
      identifier: 'n1'
    })
    expect(() => newsSchema.parse({ title: 'Hello', date: '2026-09-02T00:00:00.000Z' })).toThrow()
  })

  // Normalisation has already dropped unknown keys by the time anything is validated. A schema that silently
  // accepted them would let a variant leak past the parser boundary.
  it('refuses keys that normalisation should have dropped', () => {
    expect(() => versionSchema.parse({ ...version, absoluteVersion: '1.0.0.1' })).toThrow()
    expect(() =>
      appSchema.parse({ bundleIdentifier: 'com.example.app', name: 'E', category: 'other', bundleID: 'x' })
    ).toThrow()
  })

  // Hex never reaches the canonical shape: the parser converts it, so a hex tint here means something bypassed
  // normalisation.
  it('takes a tint in oklch and refuses hex', () => {
    const base = { id: 'example.com', name: 'Example' }
    expect(sourceSchema.parse({ ...base, tintColor: 'oklch(0.5 0.1 200)' }).tintColor).toBe('oklch(0.5 0.1 200)')
    expect(() => sourceSchema.parse({ ...base, tintColor: '#1A2B3C' })).toThrow()
    expect(() => sourceSchema.parse({ ...base, tintColor: '1a2b3c' })).toThrow()
  })
})
