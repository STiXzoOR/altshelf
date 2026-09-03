import { zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { imageSize } from '../src/images.ts'
import { entitlementsFromMachO, inspectIpa, versionFromIpa } from '../src/ipa.ts'
import { parsePlist, parseXmlPlist } from '../src/plist.ts'

const encode = (text: string) => new TextEncoder().encode(text)

const xmlPlist = (body: string) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "">\n<plist version="1.0">\n${body}\n</plist>`

const infoPlist = xmlPlist(`<dict>
  <key>CFBundleIdentifier</key><string>com.example.app</string>
  <key>CFBundleDisplayName</key><string>Example</string>
  <key>CFBundleShortVersionString</key><string>1.2.3</string>
  <key>CFBundleVersion</key><string>42</string>
  <key>CFBundleExecutable</key><string>Example</string>
  <key>MinimumOSVersion</key><string>17.4</string>
  <key>NSCameraUsageDescription</key><string>To scan a code.</string>
</dict>`)

/** A Mach-O-ish buffer with an embedded entitlements blob, which is what the reader actually looks for. */
function machOWithEntitlements(keys: string[]): Uint8Array {
  const payload = encode(xmlPlist(`<dict>${keys.map((k) => `<key>${k}</key><true/>`).join('')}</dict>`))
  const blob = new Uint8Array(8 + payload.length)
  blob.set([0xfa, 0xde, 0x71, 0x71], 0)
  new DataView(blob.buffer).setUint32(4, blob.length, false)
  blob.set(payload, 8)

  const binary = new Uint8Array(64 + blob.length)
  binary.set(encode('MACH-O PADDING PADDING PADDING '), 0)
  binary.set(blob, 64)
  return binary
}

const ipa = (over: Record<string, Uint8Array> = {}) =>
  zipSync({
    'Payload/Example.app/Info.plist': encode(infoPlist),
    'Payload/Example.app/Example': machOWithEntitlements([
      'get-task-allow',
      'application-identifier',
      'com.apple.developer.team-identifier'
    ]),
    ...over
  })

describe('parseXmlPlist', () => {
  it('reads a dictionary of strings', () => {
    expect(parseXmlPlist(xmlPlist('<dict><key>a</key><string>b</string></dict>'))).toEqual({ a: 'b' })
  })

  it.each([
    ['<true/>', true],
    ['<false/>', false],
    ['<integer>42</integer>', 42],
    ['<real>1.5</real>', 1.5],
    ['<string></string>', ''],
    ['<dict/>', {}],
    ['<array/>', []]
  ])('reads %s', (body, expected) => {
    expect(parseXmlPlist(xmlPlist(`<dict><key>k</key>${body}</dict>`))).toEqual({ k: expected })
  })

  it('reads a nested array', () => {
    expect(parseXmlPlist(xmlPlist('<array><string>a</string><string>b</string></array>'))).toEqual(['a', 'b'])
  })

  it('decodes entities, which appear in real display names', () => {
    expect(parseXmlPlist(xmlPlist('<dict><key>a</key><string>Tom &amp; Jerry &#233;</string></dict>'))).toEqual({
      a: 'Tom & Jerry é'
    })
  })

  it('skips comments, which appear in hand-edited plists', () => {
    expect(parseXmlPlist(xmlPlist('<dict><!-- note --><key>a</key><string>b</string></dict>'))).toEqual({ a: 'b' })
  })

  it.each(['no plist here', xmlPlist('<dict><key>a</key>'), xmlPlist('<dict><key>a</key><nope>x</nope></dict>')])(
    'refuses %s',
    (text) => {
      expect(() => parseXmlPlist(text)).toThrow()
    }
  )
})

describe('parsePlist', () => {
  it('takes the XML spelling', () => {
    expect(parsePlist(encode(xmlPlist('<dict><key>a</key><string>b</string></dict>')))).toEqual({ a: 'b' })
  })
})

describe('entitlementsFromMachO', () => {
  it('finds the keys inside an embedded blob', () => {
    expect(entitlementsFromMachO(machOWithEntitlements(['get-task-allow', 'keychain-access-groups'])).sort()).toEqual([
      'get-task-allow',
      'keychain-access-groups'
    ])
  })

  it('finds nothing in a buffer with no blob', () => {
    expect(entitlementsFromMachO(encode('just some bytes'))).toEqual([])
  })

  // The magic is four bytes and turns up in ordinary data; a blob that does not parse must be skipped, not thrown on.
  it('ignores a false match rather than failing', () => {
    const noise = new Uint8Array(64)
    noise.set([0xfa, 0xde, 0x71, 0x71], 8)
    new DataView(noise.buffer).setUint32(12, 40, false)
    expect(() => entitlementsFromMachO(noise)).not.toThrow()
  })
})

describe('inspectIpa', () => {
  it('reads identity and version out of the file', () => {
    expect(inspectIpa(ipa())).toMatchObject({
      bundleIdentifier: 'com.example.app',
      name: 'Example',
      version: '1.2.3',
      buildVersion: '42',
      minOSVersion: '17.4'
    })
  })

  it('collects the privacy usage descriptions the app declares', () => {
    expect(inspectIpa(ipa()).privacy).toEqual({ NSCameraUsageDescription: 'To scan a code.' })
  })

  // Every signed app has these; listing them would tell a reader nothing.
  it('drops the entitlements every app carries', () => {
    expect(inspectIpa(ipa()).entitlements).toEqual(['get-task-allow'])
  })

  it('includes an app extension entitlements', () => {
    const withExtension = ipa({
      'Payload/Example.app/PlugIns/Widget.appex/Info.plist': encode(
        xmlPlist('<dict><key>CFBundleExecutable</key><string>Widget</string></dict>')
      ),
      'Payload/Example.app/PlugIns/Widget.appex/Widget': machOWithEntitlements([
        'com.apple.security.application-groups'
      ])
    })
    expect(inspectIpa(withExtension).entitlements).toContain('com.apple.security.application-groups')
  })

  it('reports the size and a stable hash', () => {
    const bytes = ipa()
    const first = inspectIpa(bytes)
    expect(first.size).toBe(bytes.byteLength)
    expect(first.sha256).toBe(inspectIpa(bytes).sha256)
    expect(first.sha256).toHaveLength(64)
  })

  it('says what is wrong when the zip is not an IPA', () => {
    expect(() => inspectIpa(zipSync({ 'readme.txt': encode('hi') }))).toThrow(/not an IPA/)
  })
})

describe('versionFromIpa', () => {
  it('builds a version entry from what the file said', () => {
    const built = versionFromIpa(inspectIpa(ipa()), {
      downloadURL: 'https://e.com/a.ipa',
      date: '2026-09-02T00:00:00Z'
    })
    expect(built).toMatchObject({
      version: '1.2.3',
      buildVersion: '42',
      minOSVersion: '17.4',
      downloadURL: 'https://e.com/a.ipa'
    })
    expect(built['sha256']).toHaveLength(64)
  })

  it('prefers a size the caller knows over the local file size', () => {
    const built = versionFromIpa(inspectIpa(ipa()), {
      downloadURL: 'https://e.com/a.ipa',
      date: '2026-09-02T00:00:00Z',
      size: 999
    })
    expect(built['size']).toBe(999)
  })

  it('leaves out what it does not know rather than writing undefined', () => {
    const built = versionFromIpa(inspectIpa(ipa()), {
      downloadURL: 'https://e.com/a.ipa',
      date: '2026-09-02T00:00:00Z'
    })
    expect(built).not.toHaveProperty('localizedDescription')
  })
})

describe('imageSize', () => {
  const png = (width: number, height: number) => {
    const bytes = new Uint8Array(24)
    bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0)
    const view = new DataView(bytes.buffer)
    view.setUint32(16, width, false)
    view.setUint32(20, height, false)
    return bytes
  }

  it('reads a PNG header', () => {
    expect(imageSize(png(1290, 2796))).toEqual({ width: 1290, height: 2796 })
  })

  it('reads a JPEG start-of-frame', () => {
    const bytes = new Uint8Array([
      0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x0a, 0xf0, 0x05, 0x0a, 0, 0, 0, 0, 0, 0, 0
    ])
    expect(imageSize(bytes)).toEqual({ height: 2800, width: 1290 })
  })

  it.each([new Uint8Array(), new Uint8Array([1, 2, 3]), new TextEncoder().encode('GIF89a')])(
    'returns null for something that is not a PNG or JPEG',
    (bytes) => {
      expect(imageSize(bytes)).toBeNull()
    }
  )
})
