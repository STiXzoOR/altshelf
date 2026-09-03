import { zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { version } from '../../src/commands/version.ts'
import { EXIT, UsageError } from '../../src/io.ts'
import { createFakeIo } from '../../src/test-support/fake-io.ts'

const encode = (text: string) => new TextEncoder().encode(text)

const info = `<?xml version="1.0"?><plist version="1.0"><dict>
  <key>CFBundleIdentifier</key><string>com.demo.one</string>
  <key>CFBundleShortVersionString</key><string>3.0.0</string>
  <key>CFBundleVersion</key><string>7</string>
  <key>MinimumOSVersion</key><string>17.4</string>
</dict></plist>`

const ipaBytes = zipSync({ 'Payload/One.app/Info.plist': encode(info) })

const files = () => ({
  '/repo/source.meta.json': JSON.stringify({ name: 'Demo' }),
  '/repo/apps/com.demo.one.json': JSON.stringify({
    bundleIdentifier: 'com.demo.one',
    name: 'One',
    versions: [{ version: '1.0.0', date: '2026-09-01T00:00:00Z', downloadURL: 'https://e.com/a.ipa', size: 1 }]
  }),
  '/repo/build/One.ipa': new TextDecoder('latin1').decode(ipaBytes)
})

const withIpa = (over: Parameters<typeof createFakeIo>[0] = {}) => {
  const io = createFakeIo({ files: files(), ...over })
  // The fake filesystem stores text; put the real bytes back so the zip reader sees them.
  const originalRead = io.fs.read.bind(io.fs)
  io.fs.read = async (path) => (path.endsWith('One.ipa') ? ipaBytes : originalRead(path))
  return io
}

describe('altshelf version add', () => {
  it('needs the add subcommand', async () => {
    await expect(version.run(['list'], withIpa())).rejects.toBeInstanceOf(UsageError)
  })

  it('needs an app', async () => {
    await expect(version.run(['add', '--from-ipa', 'build/One.ipa'], withIpa())).rejects.toBeInstanceOf(UsageError)
  })

  // A local file has no URL, and AltStore needs one it can fetch.
  it('needs a download URL when the IPA is a local file', async () => {
    const io = withIpa()
    await expect(version.run(['add', '--app', 'com.demo.one', '--from-ipa', 'build/One.ipa'], io)).rejects.toThrow(
      /--download-url is required/
    )
  })

  it('reads the version out of the IPA rather than from an argument', async () => {
    const io = withIpa({ now: new Date('2026-09-02T00:00:00.000Z') })
    const code = await version.run(
      ['add', '--app', 'com.demo.one', '--from-ipa', 'build/One.ipa', '--download-url', 'https://e.com/One.ipa'],
      io
    )
    expect(code).toBe(EXIT.ok)

    const written = JSON.parse(io.files.get('/repo/apps/com.demo.one.json')!)
    expect(written.versions[0]).toMatchObject({
      version: '3.0.0',
      buildVersion: '7',
      minOSVersion: '17.4',
      downloadURL: 'https://e.com/One.ipa'
    })
    expect(written.versions).toHaveLength(2)
    expect(io.out()).toContain('added 3.0.0')
  })

  it('fails on an app that is not in the tree', async () => {
    const io = withIpa()
    expect(
      await version.run(
        ['add', '--app', 'com.nope', '--from-ipa', 'build/One.ipa', '--download-url', 'https://e.com/One.ipa'],
        io
      )
    ).toBe(EXIT.failed)
  })

  it('refuses a duplicate without --force', async () => {
    const io = withIpa()
    const args = [
      'add',
      '--app',
      'com.demo.one',
      '--from-ipa',
      'build/One.ipa',
      '--download-url',
      'https://e.com/One.ipa'
    ]
    await version.run(args, io)
    io.fs.read = async () => ipaBytes
    expect(await version.run(args, io)).toBe(EXIT.failed)
    expect(io.err()).toContain('already exists')
  })

  it('needs one of the three sources', async () => {
    await expect(version.run(['add', '--app', 'com.demo.one'], withIpa())).rejects.toBeInstanceOf(UsageError)
  })
})
