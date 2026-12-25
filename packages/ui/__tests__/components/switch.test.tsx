import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Switch } from '@altshelf/ui/components/switch'

describe('switch', () => {
  it('is a switch with the slots and the size its thumb is drawn from', () => {
    render(<Switch aria-label='Mature' size='sm' />)

    const control = screen.getByRole('switch', { name: 'Mature' })
    expect(control).toHaveAttribute('data-slot', 'switch')
    expect(control).toHaveAttribute('data-size', 'sm')
    expect(control).toHaveAttribute('data-unchecked')
    expect(control.querySelector('[data-slot="switch-thumb"]')).toHaveAttribute('data-unchecked')
  })

  it('is a finger’s at its large size: 52 by 32, with a thumb of 28', () => {
    render(<Switch aria-label='Mature' size='lg' />)

    const control = screen.getByRole('switch', { name: 'Mature' })
    expect(control).toHaveClass('data-[size=lg]:h-8', 'data-[size=lg]:w-13')
    expect(control.querySelector('[data-slot="switch-thumb"]')).toHaveClass('group-data-[size=lg]/switch:size-7')
  })

  it('has a white thumb at its large size in both schemes, as iOS has', () => {
    render(<Switch aria-label='Mature' size='lg' defaultChecked />)

    const thumb = screen.getByRole('switch').querySelector('[data-slot="switch-thumb"]')
    expect(thumb).toHaveClass('bg-white')
    expect(thumb?.className).not.toMatch(/dark:data-(un)?checked:bg-/)
  })

  it('is turned by the pointer and by Space, and says so each time', async () => {
    const onCheckedChange = vi.fn()
    render(<Switch aria-label='Mature' onCheckedChange={onCheckedChange} />)

    await userEvent.click(screen.getByRole('switch'))
    expect(screen.getByRole('switch')).toBeChecked()
    expect(screen.getByRole('switch')).toHaveAttribute('data-checked')
    await userEvent.keyboard(' ')
    expect(screen.getByRole('switch')).not.toBeChecked()
    expect(onCheckedChange.mock.calls.map(([checked]) => checked)).toEqual([true, false])
  })

  it('stays as it is while it is disabled', async () => {
    const onCheckedChange = vi.fn()
    render(<Switch aria-label='Mature' disabled onCheckedChange={onCheckedChange} />)

    await userEvent.click(screen.getByRole('switch'), { pointerEventsCheck: 0 })

    expect(onCheckedChange).not.toHaveBeenCalled()
    expect(screen.getByRole('switch')).toHaveAttribute('data-disabled')
  })

  it('is submitted with its form while it is on', () => {
    const view = render(
      <form>
        <Switch aria-label='Mature' name='mature' defaultChecked />
      </form>
    )

    expect(new FormData(view.container.querySelector('form')!).has('mature')).toBe(true)
  })
})
