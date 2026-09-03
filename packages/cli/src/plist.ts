/**
 * Property lists, in both spellings Apple uses.
 *
 * An IPA's `Info.plist` is XML in some builds and binary `bplist00` in others, and a Mach-O's embedded entitlements
 * blob is usually XML. Reading either is the only way to learn an app's bundle identifier, version and permissions
 * from the file itself rather than from what a maintainer typed.
 *
 * Both readers are the `plist` package's. Apple's format has enough corners - real numbers, dates, base64 data,
 * nested arrays, the binary variant's offset tables - that a hand-written parser is a liability rather than a saved
 * dependency.
 */
// Named imports: `plist` is CommonJS, and its default export is not the namespace under Node's ESM interop.
import { parse as parseXml, parseBinary } from 'plist'

export type PlistValue = string | number | boolean | Date | Uint8Array | PlistValue[] | { [key: string]: PlistValue }

export function parseXmlPlist(text: string): PlistValue {
  if (!text.includes('<plist')) {
    throw new Error('plist: no <plist> element')
  }
  return parseXml(text) as PlistValue
}

/** Either spelling, into a plain object. */
export function parsePlist(bytes: Uint8Array): PlistValue {
  const header = new TextDecoder().decode(bytes.subarray(0, 8))
  if (header === 'bplist00') {
    return parseBinary(Buffer.from(bytes)) as PlistValue
  }
  return parseXmlPlist(new TextDecoder().decode(bytes))
}
