import { describe, expect, it } from 'vitest'
import type { Diagnostic } from '@altshelf/core/validate'
import { formatBytes, formatDiagnostics, formatTable } from '../src/format.ts'

const diagnostic = (over: Partial<Diagnostic> = {}): Diagnostic => ({
  code: 'E06',
  severity: 'error',
  message: 'URLs must use https://',
  path: '/apps/0/iconURL',
  ...over
})

describe('formatDiagnostics', () => {
  it('puts errors before warnings, whatever order they arrive in', () => {
    const output = formatDiagnostics([diagnostic({ code: 'W05', severity: 'warning' }), diagnostic()])
    expect(output.indexOf('E06')).toBeLessThan(output.indexOf('W05'))
  })

  it('ends with a count that reads correctly in the singular', () => {
    expect(formatDiagnostics([diagnostic()])).toContain('1 error, 0 warnings')
    expect(formatDiagnostics([])).toContain('0 errors, 0 warnings')
  })

  it('puts the code and path on one line and the message on the next', () => {
    expect(formatDiagnostics([diagnostic()])).toContain('x E06 /apps/0/iconURL\n    URLs must use https://')
  })
})

describe('formatTable', () => {
  it('aligns columns and does not pad the last one', () => {
    expect(
      formatTable([
        ['id', 'apps'],
        ['a-very-long-id', '3']
      ])
    ).toBe('id              apps\na-very-long-id  3\n')
  })

  it('returns nothing for no rows', () => {
    expect(formatTable([])).toBe('')
  })
})

describe('formatBytes', () => {
  it.each([
    [0, '0 B'],
    [512, '512 B'],
    [1024, '1.0 KB'],
    [1536, '1.5 KB'],
    [1048576, '1.0 MB'],
    [8_700_000, '8.3 MB']
  ])('formats %i as %s', (bytes, expected) => {
    expect(formatBytes(bytes)).toBe(expected)
  })

  it('does not pretend to know a size it was not given', () => {
    expect(formatBytes(Number.NaN)).toBe('-')
    expect(formatBytes(-1)).toBe('-')
  })
})
