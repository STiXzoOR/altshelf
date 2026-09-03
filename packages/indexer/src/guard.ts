/**
 * The refusal list of spec §12.
 *
 * Every URL the indexer fetches came from a stranger: a submission, a crawler proposal, or a directory this project
 * does not control. A fetcher that will connect to whatever DNS points at is a server-side request forgery hole, and
 * the address that matters most — `169.254.169.254` — hands out cloud credentials to anyone who can make the server
 * ask for them.
 *
 * So this is an allow-by-exclusion check over the address a hostname actually resolves to, not over the hostname.
 * A hostname is not evidence of anything: `localtest.me` resolves to 127.0.0.1 and is a perfectly ordinary public
 * name. The caller resolves DNS first and passes what came back, and re-checks after every redirect.
 *
 * Anything unparseable is refused. A guard that fails open is not a guard.
 */
import { isIP } from 'node:net'

interface Cidr {
  base: number
  mask: number
}

function toCidr(notation: string): Cidr {
  const slash = notation.indexOf('/')
  const bits = Number(notation.slice(slash + 1))
  return { base: ipv4ToInt(notation.slice(0, slash)) ?? 0, mask: bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0 }
}

function ipv4ToInt(address: string): number | null {
  const parts = address.split('.')
  if (parts.length !== 4) {
    return null
  }

  let value = 0
  for (const part of parts) {
    // `Number('')` is 0 and `Number('01')` is 1, so check the shape before trusting the number.
    if (!/^\d{1,3}$/.test(part)) {
      return null
    }
    const octet = Number(part)
    if (octet > 255) {
      return null
    }
    value = (value << 8) | octet
  }
  return value >>> 0
}

/**
 * Every IPv4 range that is not a public host, from the IANA special-purpose registry.
 *
 * `240.0.0.0/4` covers the broadcast address, and `100.64.0.0/10` is carrier-grade NAT — reachable from inside a
 * provider's network and therefore not somewhere this server should be persuaded to connect.
 */
const BLOCKED_V4 = [
  '0.0.0.0/8',
  '10.0.0.0/8',
  '100.64.0.0/10',
  '127.0.0.0/8',
  '169.254.0.0/16',
  '172.16.0.0/12',
  '192.0.0.0/24',
  '192.0.2.0/24',
  '192.88.99.0/24',
  '192.168.0.0/16',
  '198.18.0.0/15',
  '198.51.100.0/24',
  '203.0.113.0/24',
  '224.0.0.0/4',
  '240.0.0.0/4'
].map(toCidr)

/** Expands an IPv6 literal, including `::` and a trailing embedded IPv4, into its sixteen bytes. */
function parseIPv6(address: string): Uint8Array | null {
  const halves = address.split('::')
  if (halves.length > 2) {
    return null
  }

  const groups: number[] = []
  const tail: number[] = []

  const readInto = (target: number[], text: string): boolean => {
    if (text === '') {
      return true
    }
    for (const piece of text.split(':')) {
      if (piece.includes('.')) {
        const embedded = ipv4ToInt(piece)
        if (embedded === null) {
          return false
        }
        target.push((embedded >>> 16) & 0xffff, embedded & 0xffff)
        continue
      }
      if (!/^[0-9a-fA-F]{1,4}$/.test(piece)) {
        return false
      }
      target.push(Number.parseInt(piece, 16))
    }
    return true
  }

  if (!readInto(groups, halves[0] ?? '')) {
    return null
  }
  if (halves.length === 2 && !readInto(tail, halves[1] ?? '')) {
    return null
  }

  const missing = 8 - groups.length - tail.length
  if (halves.length === 1 ? missing !== 0 : missing < 0) {
    return null
  }

  const all = [...groups, ...Array.from({ length: halves.length === 2 ? missing : 0 }, () => 0), ...tail]
  const bytes = new Uint8Array(16)
  for (const [index, group] of all.entries()) {
    bytes[index * 2] = (group >>> 8) & 0xff
    bytes[index * 2 + 1] = group & 0xff
  }
  return bytes
}

function isPublicV6(bytes: Uint8Array): boolean {
  const leading = bytes.slice(0, 10)

  // `::` and `::1` — unspecified and loopback.
  if (bytes.every((byte, index) => (index === 15 ? byte === 0 || byte === 1 : byte === 0))) {
    return false
  }

  // `::ffff:0:0/96` — an IPv4 address wearing an IPv6 coat. Check the address it actually is.
  if (leading.every((byte) => byte === 0) && bytes[10] === 0xff && bytes[11] === 0xff) {
    return isPublicAddress(`${bytes[12]}.${bytes[13]}.${bytes[14]}.${bytes[15]}`)
  }

  const first = bytes[0] ?? 0
  const second = bytes[1] ?? 0

  // `fc00::/7` unique local, `fe80::/10` link-local, `ff00::/8` multicast.
  return (first & 0xfe) !== 0xfc && !(first === 0xfe && (second & 0xc0) === 0x80) && first !== 0xff
}

export function isPublicAddress(address: string): boolean {
  const family = isIP(address)

  if (family === 4) {
    const value = ipv4ToInt(address)
    return value !== null && !BLOCKED_V4.some((range) => (value & range.mask) >>> 0 === range.base)
  }

  if (family === 6) {
    const bytes = parseIPv6(address)
    return bytes !== null && isPublicV6(bytes)
  }

  return false
}

export class RefusedAddressError extends Error {
  readonly address: string

  constructor(address: string) {
    super(`refused ${address}: not a public address`)
    this.name = 'RefusedAddressError'
    this.address = address
  }
}

export function assertPublicAddress(address: string): void {
  if (!isPublicAddress(address)) {
    throw new RefusedAddressError(address)
  }
}
