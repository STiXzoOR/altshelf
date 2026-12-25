import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText
} from '@altshelf/ui/components/input-group'

const search = () =>
  render(
    <InputGroup aria-label='Search'>
      <InputGroupInput type='search' aria-label='Search apps' />
      <InputGroupAddon>
        <InputGroupText>glass</InputGroupText>
      </InputGroupAddon>
      <InputGroupAddon align='inline-end'>
        <InputGroupButton>Clear</InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )

describe('input group', () => {
  it('names its field with the slot its own focus ring looks for', () => {
    search()

    expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveAttribute('data-slot', 'input-group-control')
    expect(screen.getByRole('group', { name: 'Search' })).toHaveAttribute('data-slot', 'input-group')
  })

  it('puts the caret in the field when its ornament is pressed', async () => {
    search()

    await userEvent.click(screen.getByText('glass'))

    expect(screen.getByRole('searchbox')).toHaveFocus()
  })

  it('leaves the focus on a button inside it', async () => {
    search()

    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))

    expect(screen.getByRole('button', { name: 'Clear' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Clear' })).toHaveAttribute('data-size', 'xs')
  })
})
