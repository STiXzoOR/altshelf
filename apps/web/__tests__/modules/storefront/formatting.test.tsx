import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { VersionList } from '@/modules/storefront/version-list'
import { render } from '../../helpers/render'

/**
 * The storefront formats through one system.
 *
 * These are the cases `modules/shell/locale.ts` was tested on before milestone 5 replaced it with `next-intl`'s
 * formatter. They are asserted through a component rather than through a helper because the helper is the thing
 * that went away: what has to survive is the words on the screen.
 */
describe('the storefront formats through one system', () => {
  it('writes a release date the British way', () => {
    render(<VersionList versions={[{ version: '1.0', date: '2026-09-02T00:00:00.000Z' }]} />)
    expect(screen.getByText('2 September 2026')).toBeInTheDocument()
  })

  it('words a size in megabytes', () => {
    render(<VersionList versions={[{ version: '1.0', size: 41_000_000 }]} />)
    expect(screen.getByText('41 MB')).toBeInTheDocument()
  })

  it('switches to gigabytes once megabytes stop being readable', () => {
    // Milestone 4's review pass found this: a 1.08 GB emulator read as "1,076 MB", which no store shows. The
    // behaviour lived in `formatSize` and has to survive the move to `next-intl`'s formatter.
    render(<VersionList versions={[{ version: '1.0', size: 1_076_407_494 }]} />)
    expect(screen.getByText('1.1 GB')).toBeInTheDocument()
  })

  it.each([
    [420_000, '420 kB'],
    [999_400, '999 kB'],
    [999_600, '1 MB'],
    [12, '1 kB']
  ])('never says that %s bytes are none', (size, words) => {
    render(<VersionList versions={[{ version: '1.0', size }]} />)
    expect(screen.getByText(words)).toBeInTheDocument()
  })

  it('stays in megabytes right up to the boundary', () => {
    render(<VersionList versions={[{ version: '1.0', size: 999_000_000 }]} />)
    expect(screen.getByText('999 MB')).toBeInTheDocument()
  })

  it('reads its empty state from the catalogue', () => {
    render(<VersionList versions={[]} />)
    expect(screen.getByText('No version history')).toBeInTheDocument()
  })
})
