import { buildBinary } from 'plist'
import { describe, expect, it } from 'vitest'
import { parsePlist } from '../src/plist.ts'

/**
 * `PlistValue` promises every integer as a `number`, and what is read here ends up in JSON, which refuses a
 * `bigint`. An integer past 2^53 is the only one a reader could be tempted to hand back as something else.
 */
describe('parsePlist', () => {
  const BEYOND_SAFE = 9_007_199_254_740_993n

  it('reads an XML integer past 2^53 as a number', () => {
    const xml = `<?xml version="1.0"?><plist version="1.0"><dict><key>Size</key><integer>${BEYOND_SAFE}</integer></dict></plist>`

    expect(parsePlist(new TextEncoder().encode(xml))).toEqual({ Size: Number(BEYOND_SAFE) })
  })

  it('reads a binary integer past 2^53 as a number', () => {
    const bytes = new Uint8Array(buildBinary({ Size: BEYOND_SAFE }))

    expect(parsePlist(bytes)).toEqual({ Size: Number(BEYOND_SAFE) })
  })
})
