import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { toast, ToastProvider } from '@altshelf/ui/components/toast'
import { ShareButton } from '@/components/storefront/share-button'
import { render } from '../../helpers/render'

/**
 * Share, on a hero (§19.6). The platform's sheet where it exists, the clipboard where it does not, and a toast that says
 * the link went somewhere, which UI SDK announces as well.
 */
const share = vi.fn<(data: ShareData) => Promise<void>>()
const writeText = vi.fn<(text: string) => Promise<void>>()

beforeEach(() => {
  share.mockReset().mockResolvedValue(undefined)
  writeText.mockReset().mockResolvedValue(undefined)
})

afterEach(() => {
  act(() => toast.dismiss())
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

  it('confirms a copy with a toast, not a hidden live region', async () => {
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } })
    render(
      <>
        <ShareButton {...props} />
        <ToastProvider label='Notifications' closeLabel='Close' />
      </>
    )

    await userEvent.click(screen.getByRole('button', { name: 'Share' }))
    await userEvent.click(screen.getByRole('button', { name: 'Share' }))

    expect(writeText).toHaveBeenCalledWith(props.url)
    // One, however often it is pressed.
    const region = await screen.findByRole('region', { name: 'Notifications' })
    expect(within(region).getAllByText('Link copied')).toHaveLength(1)
    expect(document.querySelector('[data-slot="share-button-status"]')).toBeNull()
  })

  it('says nothing of a copy the browser refused', async () => {
    writeText.mockRejectedValue(new Error('denied'))
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } })
    render(
      <>
        <ShareButton {...props} />
        <ToastProvider label='Notifications' closeLabel='Close' />
      </>
    )

    await userEvent.click(screen.getByRole('button', { name: 'Share' }))

    expect(writeText).toHaveBeenCalled()
    expect(document.querySelector('[data-slot="toast"]')).toBeNull()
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
