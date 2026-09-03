import { describe, expect, it } from 'vitest'
import { assertPublicAddress, isPublicAddress } from '../src/guard.ts'

// Spec §12. These are not defaults with a sensible fallback: the URLs in the registry come from strangers, and a
// fetcher that will connect to 169.254.169.254 on their behalf is a credential-disclosure bug, not a slow page.
describe('isPublicAddress', () => {
  it.each([
    ['IPv4 loopback', '127.0.0.1'],
    ['IPv4 loopback, alternative form', '127.1.2.3'],
    ['this-host', '0.0.0.0'],
    ['private class A', '10.0.0.1'],
    ['private class B, low', '172.16.0.1'],
    ['private class B, high', '172.31.255.254'],
    ['private class C', '192.168.1.1'],
    ['link-local', '169.254.1.1'],
    ['cloud metadata', '169.254.169.254'],
    ['carrier-grade NAT', '100.64.0.1'],
    ['IETF protocol assignments', '192.0.0.1'],
    ['benchmarking', '198.18.0.1'],
    ['multicast', '224.0.0.1'],
    ['broadcast', '255.255.255.255'],
    ['IPv6 loopback', '::1'],
    ['IPv6 unspecified', '::'],
    ['IPv6 unique local', 'fd00::1'],
    ['IPv6 link-local', 'fe80::1'],
    ['IPv4-mapped IPv6 loopback', '::ffff:127.0.0.1'],
    ['IPv4-mapped IPv6 private', '::ffff:10.0.0.1']
  ])('refuses %s', (_label, address) => {
    expect(isPublicAddress(address)).toBe(false)
  })

  it.each([
    ['a public IPv4 address', '93.184.216.34'],
    ['another public IPv4 address', '1.1.1.1'],
    ['172.32 is outside the private range', '172.32.0.1'],
    ['a public IPv6 address', '2606:4700:4700::1111']
  ])('allows %s', (_label, address) => {
    expect(isPublicAddress(address)).toBe(true)
  })

  it('refuses anything it cannot parse, rather than assuming it is fine', () => {
    expect(isPublicAddress('not-an-address')).toBe(false)
  })
})

describe('assertPublicAddress', () => {
  it('names the address it refused, so a maintainer can tell why a source will not index', () => {
    expect(() => assertPublicAddress('169.254.169.254')).toThrow(/169\.254\.169\.254/)
  })

  it('returns quietly for a public address', () => {
    expect(() => assertPublicAddress('93.184.216.34')).not.toThrow()
  })
})
