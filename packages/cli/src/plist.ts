/**
 * Property lists, in both spellings Apple uses.
 *
 * An IPA's `Info.plist` is XML in some builds and binary `bplist00` in others, and a Mach-O's embedded entitlements
 * blob is usually XML. Reading either is the only way to learn an app's bundle identifier, version and permissions
 * from the file itself rather than from what a maintainer typed.
 *
 * The XML reader is hand-written because the format used here is a closed set of six tags, and a general XML parser
 * would be a much larger surface for a much smaller job.
 */
import bplist from 'bplist-parser'

export type PlistValue = string | number | boolean | Date | Uint8Array | PlistValue[] | { [key: string]: PlistValue }

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

const decodeEntities = (text: string): string =>
  text.replaceAll(/&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, (_match, entity: string) =>
    entity.startsWith('#')
      ? String.fromCodePoint(
          entity[1] === 'x' ? Number.parseInt(entity.slice(2), 16) : Number.parseInt(entity.slice(1), 10)
        )
      : (ENTITIES[entity] ?? _match)
  )

const OPEN = /<([a-zA-Z]+)(?:\s[^>]*)?(\/)?>/y
const KEY = /<key>([\s\S]*?)<\/key>/y
const WHITESPACE = /\s*/y

/** Skips whitespace and comments, which appear in hand-edited plists. */
function skip(text: string, from: number): number {
  let at = from
  for (;;) {
    WHITESPACE.lastIndex = at
    WHITESPACE.exec(text)
    at = WHITESPACE.lastIndex
    if (!text.startsWith('<!--', at)) {
      return at
    }
    const end = text.indexOf('-->', at)
    if (end < 0) {
      throw new Error('plist: unterminated comment')
    }
    at = end + 3
  }
}

const EMPTY: Record<string, PlistValue> = {
  true: true,
  false: false,
  dict: {},
  array: [],
  string: '',
  data: new Uint8Array()
}

function parseValue(text: string, from: number): { value: PlistValue; at: number } {
  let at = skip(text, from)
  OPEN.lastIndex = at
  const open = OPEN.exec(text)
  if (open === null) {
    throw new Error(`plist: unexpected content at offset ${at}`)
  }

  const tag = open[1]!
  at = OPEN.lastIndex

  if (open[2] !== undefined) {
    const empty = EMPTY[tag]
    if (empty === undefined) {
      throw new Error(`plist: unexpected <${tag}/>`)
    }
    return { value: empty, at }
  }

  if (tag === 'dict') {
    const dictionary: Record<string, PlistValue> = {}
    for (;;) {
      at = skip(text, at)
      if (text.startsWith('</dict>', at)) {
        return { value: dictionary, at: at + 7 }
      }
      KEY.lastIndex = at
      const key = KEY.exec(text)
      if (key === null) {
        throw new Error(`plist: expected <key> at offset ${at}`)
      }
      const parsed = parseValue(text, KEY.lastIndex)
      dictionary[decodeEntities(key[1]!)] = parsed.value
      at = parsed.at
    }
  }

  if (tag === 'array') {
    const items: PlistValue[] = []
    for (;;) {
      at = skip(text, at)
      if (text.startsWith('</array>', at)) {
        return { value: items, at: at + 8 }
      }
      const parsed = parseValue(text, at)
      items.push(parsed.value)
      at = parsed.at
    }
  }

  const close = `</${tag}>`
  const end = text.indexOf(close, at)
  if (end < 0) {
    throw new Error(`plist: missing ${close}`)
  }
  const raw = text.slice(at, end)
  at = end + close.length

  switch (tag) {
    case 'string':
      return { value: decodeEntities(raw), at }
    case 'integer':
    case 'real':
      return { value: Number(raw.trim()), at }
    case 'date':
      return { value: new Date(raw.trim()), at }
    case 'data':
      return { value: Uint8Array.from(Buffer.from(raw.replaceAll(/\s+/g, ''), 'base64')), at }
    default:
      throw new Error(`plist: unsupported tag <${tag}>`)
  }
}

export function parseXmlPlist(text: string): PlistValue {
  const start = text.indexOf('<plist')
  if (start < 0) {
    throw new Error('plist: no <plist> element')
  }
  return parseValue(text, text.indexOf('>', start) + 1).value
}

/** Either spelling, into a plain object. */
export function parsePlist(bytes: Uint8Array): PlistValue {
  const header = new TextDecoder().decode(bytes.subarray(0, 8))
  if (header === 'bplist00') {
    return (bplist.parseBuffer(Buffer.from(bytes)) as PlistValue[])[0] as PlistValue
  }
  return parseXmlPlist(new TextDecoder().decode(bytes))
}
