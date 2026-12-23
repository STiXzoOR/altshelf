import { fireEvent, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { InstallActions } from '@/modules/storefront/install-actions'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/**
 * The control that hands a source to a client, under the reader's store (ADR 0043).
 *
 * Under every store it is the sheet of the clients and the address to copy; under one store it is that client's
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

  it('links Classic and PAL each to its own scheme', () => {
    const classic = render(<InstallActions feedUrl={FEED} label='Get' title='Install' store='classic' />)
    expect(classic.getByRole('link', { name: 'Get' })).toHaveAttribute(
      'href',
      `altstore-classic://source?url=${encodeURIComponent(FEED)}`
    )
    classic.unmount()

    const pal = render(<InstallActions feedUrl={FEED} label='Get' title='Install' store='pal' />)
    expect(pal.getByRole('link', { name: 'Get' })).toHaveAttribute(
      'href',
      `altstore-pal://source?url=${encodeURIComponent(FEED)}`
    )
  })

  it('hands LiveContainer the app itself', () => {
    render(
      <InstallActions
        feedUrl={FEED}
        downloadUrl='https://example.com/a.ipa'
        label='Get'
        title='Install'
        store='livecontainer'
      />
    )

    expect(screen.getByRole('link', { name: 'Get' })).toHaveAttribute(
      'href',
      'livecontainer://install?url=https%3A%2F%2Fexample.com%2Fa.ipa'
    )
  })

  it.each([
    ['feather', 'http://example.com/a.ipa'],
    ['feather', undefined],
    ['livecontainer', undefined],
    ['livecontainer', 'not an address']
  ] as const)('offers nothing under %s when the app’s address is %s', (store, downloadUrl) => {
    const view = render(
      <InstallActions feedUrl={FEED} downloadUrl={downloadUrl} label='Get' title='Install' store={store} />
    )

    expect(view.container).toBeEmptyDOMElement()
  })

  it('lists all five clients and the address to copy when there is an app to hand over', async () => {
    render(
      <InstallActions feedUrl={FEED} downloadUrl='https://example.com/a.ipa' label='Get' title='Install' store='all' />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Get' }))
    await screen.findByRole('dialog', { name: 'Install' })

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Open in AltStore PAL',
      'Open in AltStore',
      'Open in SideStore',
      'Open in Feather',
      'Open in LiveContainer'
    ])
    expect(screen.getByRole('link', { name: 'Open in Feather' })).toHaveAttribute(
      'href',
      'feather://install/https://example.com/a.ipa'
    )
    expect(screen.getByRole('button', { name: 'Copy the feed address' })).toBeInTheDocument()
  })

  it('leaves out only Feather when the app’s address is not https', async () => {
    render(
      <InstallActions feedUrl={FEED} downloadUrl='http://example.com/a.ipa' label='Get' title='Install' store='all' />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Get' }))
    await screen.findByRole('dialog', { name: 'Install' })

    expect(screen.queryByRole('link', { name: 'Open in Feather' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Open in LiveContainer' })).toBeInTheDocument()
  })

  it('offers Feather nothing for a source holding a PAL app, and LiveContainer the source itself', () => {
    const feather = render(<InstallActions feedUrl={FEED} hasPalApp label='Add' title='Add' store='feather' />)
    expect(feather.container).toBeEmptyDOMElement()
    feather.unmount()

    render(<InstallActions feedUrl={FEED} hasPalApp label='Add' title='Add' store='livecontainer' />)
    expect(screen.getByRole('link', { name: 'Add' })).toHaveAttribute(
      'href',
      `livecontainer://source?url=${encodeURIComponent(FEED)}`
    )
  })

  it('adds a source without a PAL app to Feather', () => {
    render(<InstallActions feedUrl={FEED} hasPalApp={false} label='Add' title='Add' store='feather' />)

    expect(screen.getByRole('link', { name: 'Add' })).toHaveAttribute('href', `feather://source/${FEED}`)
  })

  it.each([
    [true, ['Open in AltStore PAL', 'Open in AltStore', 'Open in SideStore', 'Open in LiveContainer']],
    [
      false,
      ['Open in AltStore PAL', 'Open in AltStore', 'Open in SideStore', 'Open in Feather', 'Open in LiveContainer']
    ]
  ])('lists the clients that take the source when holding a PAL app is %s', async (hasPalApp, clients) => {
    render(<InstallActions feedUrl={FEED} hasPalApp={hasPalApp} label='Add' title='Add it' store='all' />)
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    await screen.findByRole('dialog', { name: 'Add it' })

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(clients)
  })
})
