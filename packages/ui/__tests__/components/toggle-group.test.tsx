import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ToggleGroup, ToggleGroupItem } from '@altshelf/ui/components/toggle-group'

const scheme = (onValueChange = vi.fn()) =>
  render(
    <ToggleGroup aria-label='Scheme' defaultValue={['light']} onValueChange={onValueChange} size='sm'>
      <ToggleGroupItem value='light'>Light</ToggleGroupItem>
      <ToggleGroupItem value='dark'>Dark</ToggleGroupItem>
    </ToggleGroup>
  )

describe('toggle group', () => {
  it('is a named group whose items know its size', () => {
    scheme()

    expect(screen.getByRole('group', { name: 'Scheme' })).toHaveAttribute('data-slot', 'toggle-group')
    expect(screen.getByRole('button', { name: 'Dark' })).toHaveAttribute('data-slot', 'toggle-group-item')
    expect(screen.getByRole('button', { name: 'Dark' })).toHaveAttribute('data-size', 'sm')
  })

  it('holds one choice, and lets it go when it is pressed again', async () => {
    const onValueChange = vi.fn()
    scheme(onValueChange)

    await userEvent.click(screen.getByRole('button', { name: 'Dark' }))
    expect(screen.getByRole('button', { name: 'Light' })).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(screen.getByRole('button', { name: 'Dark' }))

    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([['dark'], []])
  })

  it('is one stop for Tab; the arrows move without choosing and wrap at the end', async () => {
    const onValueChange = vi.fn()
    scheme(onValueChange)

    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}')
    const next = document.activeElement
    await userEvent.keyboard('{ArrowRight}')

    expect(next).toHaveAttribute('data-slot', 'toggle-group-item')
    expect(document.activeElement).not.toBe(next)
    expect(document.activeElement).toHaveAttribute('data-slot', 'toggle-group-item')
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('lets a component built on it name the group and the items', () => {
    render(
      <ToggleGroup aria-label='Store' data-slot='segmented' data-variant='rows'>
        <ToggleGroupItem value='pal' data-slot='segmented-item'>
          PAL
        </ToggleGroupItem>
      </ToggleGroup>
    )

    expect(screen.getByRole('group')).toHaveAttribute('data-slot', 'segmented')
    expect(screen.getByRole('group')).toHaveAttribute('data-variant', 'rows')
    expect(screen.getByRole('button')).toHaveAttribute('data-slot', 'segmented-item')
  })
})
