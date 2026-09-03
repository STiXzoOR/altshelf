import { describe, expect, it } from 'vitest'
import { ENTITLEMENTS } from '../src/data/entitlements.ts'
import { PRIVACY } from '../src/data/privacy.ts'
import { collapseEntitlements, describeEntitlement, describePrivacyKey } from '../src/permissions.ts'

describe('describeEntitlement', () => {
  it('gives a known key a name and a sentence rather than the identifier', () => {
    const described = describeEntitlement('get-task-allow')
    expect(described.known).toBe(true)
    expect(described.name).toBe('Debuggable')
    expect(described.description).toMatch(/debugger/i)
  })

  it('marks an unknown key rather than pretending to explain it', () => {
    const described = describeEntitlement('com.apple.developer.something-nobody-documents')
    expect(described.known).toBe(false)
    expect(described.description).toMatch(/no description/i)
  })

  it('always returns an icon, so a renderer never has to handle a missing one', () => {
    expect(describeEntitlement('whatever').icon).not.toBe('')
  })
})

describe('describePrivacyKey', () => {
  it('carries the app own usage description as the description', () => {
    const described = describePrivacyKey('NSCameraUsageDescription', 'To scan a QR code.')
    expect(described.description).toBe('To scan a QR code.')
  })

  it('humanizes a key that is not in the dictionary', () => {
    expect(describePrivacyKey('NSSpeechRecognitionUsageDescription', 'x').name).toBe('Speech Recognition')
  })

  it('prefers the dictionary name over the humanized one', () => {
    expect(describePrivacyKey('NSBluetoothPeripheralUsageDescription', 'x').name).toBe('Bluetooth (Peripherals)')
  })
})

describe('collapseEntitlements', () => {
  it('lists known entitlements individually', () => {
    const rows = collapseEntitlements(['get-task-allow', 'keychain-access-groups'])
    expect(rows).toHaveLength(2)
    expect(rows.every((row) => row.collapsed === undefined)).toBe(true)
  })

  // Most apps carry a handful of system entitlements nobody outside Apple can explain. Listing them individually
  // fills the screen with reverse-DNS and buries the ones a person might care about.
  it('collapses unknown entitlements into one row', () => {
    const rows = collapseEntitlements(['get-task-allow', 'com.apple.private.a', 'com.apple.private.b'])
    expect(rows).toHaveLength(2)
    expect(rows[1]).toMatchObject({ key: 'system', name: '2 more system entitlements', collapsed: true })
    expect(rows[1]?.description).toBe('com.apple.private.a\ncom.apple.private.b')
  })

  it('says "system entitlement" without "more" when nothing is known', () => {
    expect(collapseEntitlements(['com.apple.private.a'])[0]?.name).toBe('1 system entitlement')
  })

  it('returns nothing for an empty list', () => {
    expect(collapseEntitlements([])).toEqual([])
  })
})

describe('the dictionaries', () => {
  it('carry entries', () => {
    expect(Object.keys(ENTITLEMENTS).length).toBeGreaterThan(20)
    expect(Object.keys(PRIVACY).length).toBeGreaterThan(10)
  })

  // Nothing technical appears on screen: an entry whose name is its own reverse-DNS key explains nothing.
  it('never name an entitlement after its own identifier', () => {
    for (const [key, entry] of Object.entries(ENTITLEMENTS)) {
      expect(entry.name, key).not.toBe(key)
      expect(entry.name, key).not.toMatch(/^com\.apple/)
      expect(entry.description.length, key).toBeGreaterThan(10)
    }
  })

  it('give every privacy entry an icon', () => {
    for (const [key, entry] of Object.entries(PRIVACY)) {
      expect(entry.icon, key).toBeTypeOf('string')
    }
  })
})
