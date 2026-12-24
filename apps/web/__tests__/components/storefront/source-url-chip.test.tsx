import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { toast, ToastProvider } from '@altshelf/ui/components/toast'
import { SourceUrlChip } from '@/components/storefront/source-url-chip'
import { render } from '../../helpers/render'

/** The feed address, and the one gesture anybody wants to make with it. */

const URL = 'https://stixzoor.github.io/altsource/source.pal.json'

function stubClipboard() {
  const writeText = vi.fn(async () => undefined)
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
  return writeText
}

afterEach(() => {
  act(() => toast.dismiss())
  vi.unstubAllGlobals()
})

describe('source-url-chip', () => {
  it('shows the address it will copy, so the two cannot disagree', () => {
    stubClipboard()
    render(<SourceUrlChip label='PAL' url={URL} copyLabel='Copy PAL source URL' copiedLabel='Copied' />)

    expect(screen.getByRole('button')).toHaveTextContent(URL)
  })

  it('is as wide as its address and no wider, so it reads as a chip rather than a bar', () => {
    stubClipboard()
    render(<SourceUrlChip label='PAL' url={URL} copyLabel='Copy PAL source URL' copiedLabel='Copied' />)

    expect(screen.getByRole('button')).toHaveClass('max-w-full')
    expect(screen.getByRole('button')).not.toHaveClass('w-full')
  })

  it('copies that address when pressed', async () => {
    const writeText = stubClipboard()
    render(<SourceUrlChip label='PAL' url={URL} copyLabel='Copy PAL source URL' copiedLabel='Copied' />)

    await userEvent.click(screen.getByRole('button'))

    expect(writeText).toHaveBeenCalledWith(URL)
  })

  it('says so afterwards in a toast, in the words it was given', async () => {
    stubClipboard()
    render(
      <>
        <SourceUrlChip label='PAL' url={URL} copyLabel='Copy PAL source URL' copiedLabel='Copié' />
        <ToastProvider label='Notifications' closeLabel='Close' />
      </>
    )

    await userEvent.click(screen.getByRole('button', { name: /Copy PAL/ }))

    const region = await screen.findByRole('region', { name: 'Notifications' })
    expect(within(region).getByText('Copié')).toBeInTheDocument()
    expect(document.querySelector('[data-slot="source-url-chip-status"]')).toBeNull()
  })

  it('names the control for a reader, since the address alone is not a purpose', () => {
    stubClipboard()
    render(<SourceUrlChip label='PAL' url={URL} copyLabel='Copy PAL source URL' copiedLabel='Copied' />)

    expect(screen.getByRole('button', { name: /Copy PAL source URL/ })).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    stubClipboard()
    const view = render(<SourceUrlChip label='PAL' url={URL} copyLabel='Copy PAL source URL' copiedLabel='Copied' />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('the chip’s accessible name', () => {
  it('contains the words on screen, so the name a reader hears is the chip they see', () => {
    // Review against the preview, 2026-09-04: axe failed label-content-name-mismatch on an aria-label that named
    // the action but not the address.
    render(
      <SourceUrlChip
        label='Feed'
        url='https://stix.example/apps.json'
        copyLabel='Copy the feed address'
        copiedLabel='Copied'
      />
    )
    const button = screen.getByRole('button')

    expect(button).not.toHaveAttribute('aria-label')
    expect(button).toHaveAccessibleName(expect.stringContaining('https://stix.example/apps.json'))
    expect(button).toHaveAccessibleName(expect.stringContaining('Copy the feed address'))
  })
})
