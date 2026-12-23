import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FieldLabel } from '@altshelf/ui/components/field'
import { RadioGroup, RadioGroupItem } from '@altshelf/ui/components/radio-group'

const relationship = (onValueChange = vi.fn()) =>
  render(
    <form>
      <RadioGroup aria-label='Relationship' name='relationship' onValueChange={onValueChange}>
        <RadioGroupItem id='developer' value='developer' />
        <FieldLabel htmlFor='developer'>Developer</FieldLabel>
        <RadioGroupItem id='community' value='community' />
        <FieldLabel htmlFor='community'>Community</FieldLabel>
      </RadioGroup>
    </form>
  )

describe('radio group', () => {
  it('names itself and each choice', () => {
    relationship()

    expect(screen.getByRole('radiogroup', { name: 'Relationship' })).toHaveAttribute('data-slot', 'radio-group')
    expect(screen.getByRole('radio', { name: 'Developer' })).toHaveAttribute('data-slot', 'radio-group-item')
    expect(screen.getByRole('radio', { name: 'Developer' })).not.toBeChecked()
  })

  it('is chosen by a press on the words beside it', async () => {
    const onValueChange = vi.fn()
    const view = relationship(onValueChange)

    await userEvent.click(screen.getByText('Community'))

    const chosen = screen.getByRole('radio', { name: 'Community' })
    expect(chosen).toBeChecked()
    expect(chosen).toHaveAttribute('data-checked')
    expect(chosen.querySelector('[data-slot="radio-group-indicator"]')).toBeInTheDocument()
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['community'])
    expect(new FormData(view.container.querySelector('form')!).get('relationship')).toBe('community')
  })

  it('is one stop for Tab, and the arrows choose inside it', async () => {
    relationship()

    await userEvent.tab()
    expect(screen.getByRole('radio', { name: 'Developer' })).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('radio', { name: 'Community' })).toHaveFocus()
    expect(screen.getByRole('radio', { name: 'Community' })).toBeChecked()
  })

  it('takes the empty string to mean nothing is chosen', () => {
    render(
      <RadioGroup aria-label='Relationship' value=''>
        <RadioGroupItem aria-label='Developer' value='developer' />
      </RadioGroup>
    )

    expect(screen.getByRole('radio')).not.toBeChecked()
  })

  it('is 16px with a dot, and at the large size 22 with a check', () => {
    render(
      <RadioGroup aria-label='Relationship' value='developer'>
        <RadioGroupItem aria-label='Small' value='developer' />
      </RadioGroup>
    )
    render(
      <RadioGroup aria-label='Store' value='pal'>
        <RadioGroupItem size='lg' aria-label='Large' value='pal' />
      </RadioGroup>
    )

    expect(screen.getByRole('radio', { name: 'Small' })).toHaveClass('size-4')
    expect(screen.getByRole('radio', { name: 'Small' }).querySelector('svg')).toBeNull()
    expect(screen.getByRole('radio', { name: 'Large' })).toHaveClass('size-5.5', 'border-2')
    expect(screen.getByRole('radio', { name: 'Large' })).not.toHaveClass('size-4')
    expect(screen.getByRole('radio', { name: 'Large' }).querySelector('svg')).toBeInTheDocument()
  })
})
