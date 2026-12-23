import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Separator } from '@altshelf/ui/components/separator'

describe('separator', () => {
  it('runs across unless it is told otherwise', () => {
    render(<Separator />)

    const line = screen.getByRole('separator')
    expect(line).toHaveAttribute('data-slot', 'separator')
    expect(line).toHaveAttribute('aria-orientation', 'horizontal')
    expect(line).toHaveAttribute('data-orientation', 'horizontal')
  })

  it('runs down when it is upright', () => {
    render(<Separator orientation='vertical' />)

    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'vertical')
    expect(screen.getByRole('separator')).toHaveAttribute('data-orientation', 'vertical')
  })

  it('takes a slot of the caller’s, and never the focus', async () => {
    render(<Separator data-slot='item-separator' />)
    await userEvent.tab()

    expect(screen.getByRole('separator')).toHaveAttribute('data-slot', 'item-separator')
    expect(screen.getByRole('separator')).not.toHaveFocus()
  })
})
