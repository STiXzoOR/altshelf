import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Lightbox } from '@/components/storefront/lightbox'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** One screenshot, full size, over everything else. */

beforeEach(() => stubMatchMediaAtWidth(1280))
afterEach(() => vi.unstubAllGlobals())

describe('lightbox', () => {
  it('shows nothing until it is opened', () => {
    render(<Lightbox open={false} onOpenChange={vi.fn()} src='/a.png' alt='Delta screenshot 1' closeLabel='Close' />)

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows the image with the description it was given', () => {
    render(<Lightbox open onOpenChange={vi.fn()} src='/a.png' alt='Delta screenshot 1' closeLabel='Close' />)

    expect(screen.getByAltText('Delta screenshot 1')).toHaveAttribute('src', '/a.png')
  })

  it('is labelled, so a reader is told what opened', () => {
    render(<Lightbox open onOpenChange={vi.fn()} src='/a.png' alt='Delta screenshot 1' closeLabel='Close' />)

    expect(screen.getByRole('dialog')).toHaveAccessibleName('Delta screenshot 1')
  })

  it('keeps its control white on black under the pointer and in the focus, over a picture of any colour', () => {
    render(<Lightbox open onOpenChange={vi.fn()} src='/a.png' alt='Delta screenshot 1' closeLabel='Close' />)
    const close = screen.getByRole('button', { name: 'Close' })

    expect(close).toHaveClass('text-white', 'hover:text-white', 'hover:bg-black/75', 'dark:hover:bg-black/75')
    expect(close).toHaveClass('focus-visible:ring-white')
    expect(close.className).not.toMatch(/hover:bg-muted|ring-ring/)
  })

  it('has a control that answers a finger over 44px', () => {
    render(<Lightbox open onOpenChange={vi.fn()} src='/a.png' alt='Delta screenshot 1' closeLabel='Close' />)

    expect(screen.getByRole('button', { name: 'Close' })).toHaveClass('size-8', 'after:absolute', 'after:-inset-1.5')
  })

  it('closes from its own control, in the words it was given', async () => {
    const onOpenChange = vi.fn()

    render(<Lightbox open onOpenChange={onOpenChange} src='/a.png' alt='Delta screenshot 1' closeLabel='Fermer' />)
    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }))

    expect(onOpenChange).toHaveBeenCalled()
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false)
  })
})
