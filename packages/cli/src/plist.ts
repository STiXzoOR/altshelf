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
import { parse as parseXml, parseBinary } from 'plist'

/**
 * Every integer as a `number`. From version 6 `plist` hands one past 2^53 back as a `bigint` unless told otherwise,
 * and what is read here is written out as JSON, which throws on one.
 */
const NUMBERS_ONLY = { bigint: false } as const

export type PlistValue = string | number | boolean | Date | Uint8Array | PlistValue[] | { [key: string]: PlistValue }

export function parseXmlPlist(text: string): PlistValue {
  if (!text.includes('<plist')) {
    throw new Error('plist: no <plist> element')
  }
  return parseXml(text, NUMBERS_ONLY) as PlistValue
}

/** Either spelling, into a plain object. */
export function parsePlist(bytes: Uint8Array): PlistValue {
  const header = new TextDecoder().decode(bytes.subarray(0, 8))
  if (header === 'bplist00') {
    return parseBinary(Buffer.from(bytes), NUMBERS_ONLY) as PlistValue
  }
  return parseXmlPlist(new TextDecoder().decode(bytes))
}
