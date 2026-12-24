import { describe, expect, it } from 'vitest'
import { captureRequestFrom } from '../../scripts/capture-request.ts'

describe('what the capture script is asked for', () => {
  it('is every page, into the folder it is given', () => {
    expect(captureRequestFrom(['shots'])).toEqual({
      kind: 'review',
      outDir: 'shots',
      baseUrl: 'http://localhost:3100'
    })
  })

  it('is every page of the site it is given', () => {
    expect(captureRequestFrom(['shots', 'http://localhost:4000'])).toEqual({
      kind: 'review',
      outDir: 'shots',
      baseUrl: 'http://localhost:4000'
    })
  })

  it('is the pictures of the README, whose folder is fixed', () => {
    expect(captureRequestFrom(['--readme'])).toEqual({ kind: 'readme', baseUrl: 'http://localhost:3100' })
  })

  it.each([
    ['after', ['--readme', 'http://localhost:4000']],
    ['before', ['http://localhost:4000', '--readme']]
  ])('takes the address %s the option', (_where, args) => {
    expect(captureRequestFrom(args)).toEqual({ kind: 'readme', baseUrl: 'http://localhost:4000' })
  })

  it('has no slash at the end of the address, because every path begins with one', () => {
    expect(captureRequestFrom(['--readme', 'http://localhost:4000/'])).toEqual({
      kind: 'readme',
      baseUrl: 'http://localhost:4000'
    })
  })

  it.each([
    ['nothing', []],
    ['a folder where the README has its own', ['--readme', 'shots']],
    ['more than it reads', ['--readme', 'http://localhost:4000', 'shots']],
    ['more pages than one site has', ['shots', 'http://localhost:4000', 'more']],
    ['an option it does not know', ['--readmee']]
  ])('is refused with the usage for %s', (_what, args) => {
    expect(() => captureRequestFrom(args)).toThrow(/usage: capture-pages\.ts/)
  })
})
