import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { SourceUrlChip } from '@/components/storefront/source-url-chip'
import { render } from '../../helpers/render'

/** The feed address, and the one gesture anybody wants to make with it. */

const URL = 'https://stixzoor.github.io/altsource/source.pal.json'

function stubClipboard() {
  const writeText = vi.fn(async () => undefined)
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
  return writeText
}

afterEach(() => vi.unstubAllGlobals())

describe('source-url-chip', () => {
  it('shows the address it will copy, so the two cannot disagree', () => {
    stubClipboard()
    render(<SourceUrlChip label='PAL' url={URL} copyLabel='Copy PAL source URL' copiedLabel='Copied' />)

    expect(screen.getByRole('button')).toHaveTextContent(URL)
  })

  it('copies that address when pressed', async () => {
    const writeText = stubClipboard()
    render(<SourceUrlChip label='PAL' url={URL} copyLabel='Copy PAL source URL' copiedLabel='Copied' />)

    await userEvent.click(screen.getByRole('button'))

    expect(writeText).toHaveBeenCalledWith(URL)
  })

  it('says so afterwards, politely, in the words it was given', async () => {
    stubClipboard()
    const view = render(<SourceUrlChip label='PAL' url={URL} copyLabel='Copy PAL source URL' copiedLabel='Copié' />)

    await userEvent.click(screen.getByRole('button'))

    const status = view.container.querySelector('[data-slot="source-url-chip-status"]')

    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toHaveTextContent('Copié')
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
