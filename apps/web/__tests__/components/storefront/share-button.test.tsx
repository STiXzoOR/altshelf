import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { ShareButton } from '@/components/storefront/share-button'
import { render } from '../../helpers/render'

/**
 * Share, on a hero (§19.6). The platform's sheet where it exists, the clipboard where it does not, and a word in a
 * live region so a reader who cannot see the toast knows the link went somewhere.
 */
const share = vi.fn<(data: ShareData) => Promise<void>>()
const writeText = vi.fn<(text: string) => Promise<void>>()

beforeEach(() => {
  share.mockReset().mockResolvedValue(undefined)
  writeText.mockReset().mockResolvedValue(undefined)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const props = {
  url: 'https://altshelf.app/apps/com.rileytestut.Delta',
  title: 'Delta',
  label: 'Share',
  copiedLabel: 'Link copied'
}

describe('share-button', () => {
  it('hands the link to the platform’s share sheet where there is one', async () => {
    vi.stubGlobal('navigator', { ...navigator, share })
    render(<ShareButton {...props} />)

    await userEvent.click(screen.getByRole('button', { name: 'Share' }))

    expect(share).toHaveBeenCalledWith({ title: 'Delta', url: props.url })
  })

  it('copies the link and says so where there is not', async () => {
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } })
    render(<ShareButton {...props} />)

    await userEvent.click(screen.getByRole('button', { name: 'Share' }))

    expect(writeText).toHaveBeenCalledWith(props.url)
    expect(screen.getByRole('status')).toHaveTextContent('Link copied')
  })

  it('keeps its accessible name while the word is hidden below lg', () => {
    vi.stubGlobal('navigator', { ...navigator, share })
    const view = render(<ShareButton {...props} />)
    const button = screen.getByRole('button', { name: 'Share' })

    // The word is `sr-only` until `lg`, where `apps.apple.com` shows it beside the icon.
    expect(view.container.querySelector('[data-slot="share-button-label"]')).toHaveClass('sr-only', 'lg:not-sr-only')
    expect(button.querySelector('svg')).not.toBeNull()
  })

  it('has no axe violations', async () => {
    vi.stubGlobal('navigator', { ...navigator, share })
    const view = render(<ShareButton {...props} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('on a header', () => {
  it('is a round button of clear glass, 44px on a phone, and keeps its word for a reader', () => {
    const view = render(
      <ShareButton tone='tint' url='https://altshelf.app/x' title='Delta' label='Share' copiedLabel='Copied' />
    )
    const button = screen.getByRole('button', { name: 'Share' })

    expect(button).toHaveClass('material-clear', 'size-11', 'desktop:size-10', 'text-white')
    expect(button).toHaveClass('after:absolute', 'after:-inset-0.5')
    expect(button).not.toHaveClass('bg-black/25')
    expect(view.container.querySelector('[data-slot="share-button-label"]')).not.toHaveClass('lg:not-sr-only')
  })
})
