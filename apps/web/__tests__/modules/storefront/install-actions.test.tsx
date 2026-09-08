import { fireEvent, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { InstallActions } from '@/modules/storefront/install-actions'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/**
 * The control that hands a source to a client, under the reader's store (ADR 0043).
 *
 * Under every store it is the sheet of three clients and the address to copy; under one store it is that client's
 * own deep link and nothing else, because a sheet that offers an install the reader's client cannot perform is a
 * sheet offering a failure.
 */
const FEED = 'https://stix.example/apps.json'

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

describe('install-actions', () => {
  it('opens the sheet of every client under every store', async () => {
    render(<InstallActions feedUrl={FEED} label='Add this source' title='Add STiX Apps' store='all' />)
    const button = screen.getByRole('button', { name: 'Add this source' })

    expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    fireEvent.click(button)
    expect(await screen.findByRole('dialog', { name: 'Add STiX Apps' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open in AltStore PAL' })).toHaveAttribute(
      'href',
      `altstore-pal://source?url=${encodeURIComponent(FEED)}`
    )
    expect(screen.getByRole('link', { name: 'Open in SideStore' })).toBeInTheDocument()
  })

  it("is the store's own deep link under one store, with no sheet", () => {
    render(<InstallActions feedUrl={FEED} label='Get' title='Install Delta' store='sidestore' />)
    const link = screen.getByRole('link', { name: 'Get' })

    expect(link).toHaveAttribute('href', `sidestore://source?url=${encodeURIComponent(FEED)}`)
    expect(link).not.toHaveAttribute('aria-haspopup')
    expect(screen.queryByRole('button', { name: 'Get' })).toBeNull()
  })

  it('links Classic to the altstore scheme and PAL to its own', () => {
    const classic = render(<InstallActions feedUrl={FEED} label='Get' title='Install' store='classic' />)
    expect(classic.getByRole('link', { name: 'Get' })).toHaveAttribute(
      'href',
      `altstore://source?url=${encodeURIComponent(FEED)}`
    )
    classic.unmount()

    const pal = render(<InstallActions feedUrl={FEED} label='Get' title='Install' store='pal' />)
    expect(pal.getByRole('link', { name: 'Get' })).toHaveAttribute(
      'href',
      `altstore-pal://source?url=${encodeURIComponent(FEED)}`
    )
  })
})
