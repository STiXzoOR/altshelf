import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { toast, ToastProvider } from '@altshelf/ui/components/toast'
import { CopyLinkButton } from '@/components/storefront/copy-link-button'
import { render } from '../../helpers/render'

/** A page's address, on the clipboard, with a toast that says so, which UI SDK announces as well. */
const writeText = vi.fn<(text: string) => Promise<void>>()

beforeEach(() => {
  writeText.mockReset().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
})

afterEach(() => {
  act(() => toast.dismiss())
  vi.unstubAllGlobals()
})

const props = {
  url: 'https://altshelf.app/apps/com.rileytestut.Delta',
  label: 'Copy link',
  copiedLabel: 'Link copied'
}

const show = () =>
  render(
    <>
      <CopyLinkButton {...props} />
      <ToastProvider label='Notifications' closeLabel='Close' />
    </>
  )

describe('copy-link-button', () => {
  it('copies the address and confirms it with one toast, however often it is pressed', async () => {
    show()

    await userEvent.click(screen.getByRole('button', { name: 'Copy link' }))
    await userEvent.click(screen.getByRole('button', { name: 'Copy link' }))

    expect(writeText).toHaveBeenCalledWith(props.url)
    const region = await screen.findByRole('region', { name: 'Notifications' })
    expect(within(region).getAllByText('Link copied')).toHaveLength(1)
  })

  it('says nothing of a copy the browser refused', async () => {
    writeText.mockRejectedValue(new Error('denied'))
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    show()

    await userEvent.click(screen.getByRole('button', { name: 'Copy link' }))

    expect(writeText).toHaveBeenCalled()
    expect(document.querySelector('[data-slot="toast"]')).toBeNull()
  })

  it('is a round button of clear glass, 44px on a phone', () => {
    render(<CopyLinkButton {...props} />)
    const button = screen.getByRole('button', { name: 'Copy link' })

    expect(button).toHaveClass('material-clear', 'size-11', 'desktop:size-10', 'text-white')
    expect(button).toHaveClass('after:absolute', 'after:-inset-0.5')
    // Without a size class of its own, the button draws any glyph at 16.
    expect(button.querySelector('svg')).toHaveClass('size-5')
  })

  it('has no axe violations', async () => {
    const view = render(<CopyLinkButton {...props} />)

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
