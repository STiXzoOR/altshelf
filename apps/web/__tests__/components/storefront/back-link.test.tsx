import { createEvent, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BackLink } from '@/components/storefront/back-link'
import { render } from '../../helpers/render'

/** Back, as a link: to the page the reader came from when it was one of ours, and to the page above otherwise. */
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function press(init: MouseEventInit = {}) {
  const back = vi.spyOn(window.history, 'back').mockImplementation(() => undefined)
  render(<BackLink href='/apps' label='Back' />)
  const link = screen.getByRole('link', { name: 'Back' })
  const click = createEvent.click(link, init)
  // Kept from the document, where jsdom would try to follow the link.
  document.addEventListener('click', (event) => event.preventDefault(), { once: true })
  fireEvent(link, click)
  return back
}

describe('back-link', () => {
  it('draws its arrow at 22, which a button around it would make 16 without a size class', () => {
    render(<BackLink href='/apps' label='Back' />)

    expect(screen.getByRole('link', { name: 'Back' }).querySelector('svg')).toHaveClass('size-5.5')
  })

  it('is a link to the page above, so it works before any script does', () => {
    render(<BackLink href='/apps' label='Back' />)

    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/apps')
  })

  it('goes back when the page before this one is ours', () => {
    vi.stubGlobal('navigation', { canGoBack: true })

    expect(press()).toHaveBeenCalledOnce()
  })

  it('follows its link when the reader arrived here from outside, or the browser cannot say', () => {
    vi.stubGlobal('navigation', { canGoBack: false })
    expect(press()).not.toHaveBeenCalled()
  })

  it('follows its link when the browser cannot say', () => {
    expect(press()).not.toHaveBeenCalled()
  })

  it('leaves a modified click to the browser, which opens a tab for it', () => {
    vi.stubGlobal('navigation', { canGoBack: true })

    expect(press({ metaKey: true })).not.toHaveBeenCalled()
  })
})
