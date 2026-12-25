import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Toggle } from '@altshelf/ui/components/toggle'

describe('toggle', () => {
  it('stays pressed, by the pointer and by the keyboard', async () => {
    const onPressedChange = vi.fn()
    render(<Toggle onPressedChange={onPressedChange}>Star</Toggle>)

    const toggle = screen.getByRole('button', { name: 'Star' })
    expect(toggle).toHaveAttribute('data-slot', 'toggle')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(toggle).toHaveAttribute('data-pressed')
    await userEvent.keyboard('{Enter}')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(onPressedChange.mock.calls.map(([pressed]) => pressed)).toEqual([true, false])
  })

  it('does nothing while it is disabled', () => {
    const onPressedChange = vi.fn()
    render(
      <Toggle disabled onPressedChange={onPressedChange}>
        Star
      </Toggle>
    )
    screen.getByRole('button').click()

    expect(onPressedChange).not.toHaveBeenCalled()
    expect(screen.getByRole('button')).toBeDisabled()
  })
})
