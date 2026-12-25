import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ButtonGroup, ButtonGroupSeparator, ButtonGroupText } from '@altshelf/ui/components/button-group'

describe('button group', () => {
  it('is a group a reader can be told the name of', () => {
    render(<ButtonGroup aria-label='Pages'>…</ButtonGroup>)

    expect(screen.getByRole('group', { name: 'Pages' })).toHaveAttribute('data-slot', 'button-group')
  })

  it('has words that can be a label', () => {
    render(
      <ButtonGroup>
        <ButtonGroupText render={<label htmlFor='url' />}>https://</ButtonGroupText>
        <input id='url' />
      </ButtonGroup>
    )

    expect(screen.getByRole('textbox', { name: 'https://' })).toBeInTheDocument()
    expect(screen.getByText('https://')).toHaveAttribute('data-slot', 'button-group-text')
  })

  it('divides its buttons with an upright line under a slot of its own', () => {
    render(
      <ButtonGroup>
        <ButtonGroupSeparator />
      </ButtonGroup>
    )

    const line = screen.getByRole('separator')
    expect(line).toHaveAttribute('aria-orientation', 'vertical')
    expect(line).toHaveAttribute('data-slot', 'button-group-separator')
  })
})
