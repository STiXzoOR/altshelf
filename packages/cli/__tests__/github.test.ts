import { describe, expect, it } from 'vitest'
import { fetchLatestRelease, matchAsset, matchesGlob } from '../src/github.ts'
import { createFakeIo } from '../src/test-support/fake-io.ts'

const release = (over: Record<string, unknown> = {}) => ({
  tag_name: 'v1.2.3',
  name: 'Release',
  body: 'notes',
  published_at: '2026-09-02T00:00:00Z',
  html_url: 'https://github.com/o/r/releases/v1.2.3',
  assets: [{ name: 'App.ipa', size: 100, browser_download_url: 'https://e.com/App.ipa' }],
  ...over
})

const serving =
  (payload: unknown): typeof globalThis.fetch =>
  async () =>
    new Response(JSON.stringify(payload), { status: 200 })

describe('matchesGlob', () => {
  it.each([
    ['*.ipa', 'App.ipa', true],
    ['*.ipa', 'App.IPA', true],
    ['*.ipa', 'notes.ipa.txt', false],
    ['App-*.ipa', 'App-1.2.ipa', true],
    ['App-*.ipa', 'Other.ipa', false],
    ['App-*-{arm64,universal}.ipa', 'App-1.2-arm64.ipa', true],
    ['App-*-{arm64,universal}.ipa', 'App-1.2-x86.ipa', false]
  ])('%s against %s is %s', (glob, name, expected) => {
    expect(matchesGlob(name, glob)).toBe(expected)
  })
})

describe('matchAsset', () => {
  it('finds the first match', () => {
    expect(
      matchAsset(release().assets.map((a) => ({ name: a.name, size: a.size, url: a.browser_download_url }))).name
    ).toBe('App.ipa')
  })

  it('says what was there when nothing matches', () => {
    expect(() => matchAsset([{ name: 'notes.txt', size: 1, url: 'https://e.com/n' }])).toThrow(/have: notes.txt/)
  })

  it('says none when there were no assets at all', () => {
    expect(() => matchAsset([])).toThrow(/have: none/)
  })
})

describe('fetchLatestRelease', () => {
  it('normalises the payload', async () => {
    const io = createFakeIo({ fetch: serving([release()]) })
    const found = await fetchLatestRelease(io, 'o/r')
    expect(found).toMatchObject({ tag: 'v1.2.3', prerelease: false })
    expect(found.assets[0]).toMatchObject({ name: 'App.ipa', url: 'https://e.com/App.ipa' })
  })

  // A draft is not published and a prerelease is not stable; either one offered as "latest" ships an unreleased build.
  it('skips drafts and prereleases by default', async () => {
    const io = createFakeIo({
      fetch: serving([
        release({ draft: true, tag_name: 'v3' }),
        release({ prerelease: true, tag_name: 'v2' }),
        release()
      ])
    })
    expect((await fetchLatestRelease(io, 'o/r')).tag).toBe('v1.2.3')
  })

  it('takes a prerelease when asked', async () => {
    const io = createFakeIo({ fetch: serving([release({ prerelease: true, tag_name: 'v2' }), release()]) })
    expect((await fetchLatestRelease(io, 'o/r', { prerelease: true })).tag).toBe('v2')
  })

  it('says so when there is nothing to release', async () => {
    const io = createFakeIo({ fetch: serving([release({ draft: true })]) })
    await expect(fetchLatestRelease(io, 'o/r')).rejects.toThrow(/no stable release/)
  })

  it('sends the token from Io.env, not from the process', async () => {
    let sent: string | undefined
    const io = createFakeIo({
      env: { GITHUB_TOKEN: 'secret' },
      fetch: async (_url: unknown, init?: RequestInit) => {
        sent = (init?.headers as Record<string, string> | undefined)?.['authorization']
        return new Response(JSON.stringify([release()]), { status: 200 })
      }
    })
    await fetchLatestRelease(io, 'o/r')
    expect(sent).toBe('Bearer secret')
  })
})
