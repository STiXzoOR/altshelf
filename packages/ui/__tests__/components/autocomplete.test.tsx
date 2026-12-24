import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList
} from '@altshelf/ui/components/autocomplete'
import { InputGroup, InputGroupInput } from '@altshelf/ui/components/input-group'

const APPS = ['Delta', 'DolphiniOS', 'UTM']

const renderApps = (props: Partial<React.ComponentProps<typeof Autocomplete>> = {}) =>
  render(
    <main data-testid='host'>
      <Autocomplete {...props}>
        <InputGroup>
          <AutocompleteInput render={<InputGroupInput />} data-slot='input-group-control' aria-label='Search' />
        </InputGroup>
        <AutocompleteContent>
          <AutocompleteEmpty>Nothing matched</AutocompleteEmpty>
          <AutocompleteList aria-label='Suggestions'>
            <AutocompleteGroup>
              <AutocompleteGroupLabel>Apps</AutocompleteGroupLabel>
              {APPS.map((name) => (
                <AutocompleteItem key={name} value={name} label={name}>
                  {name}
                </AutocompleteItem>
              ))}
            </AutocompleteGroup>
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>
    </main>
  )

const field = () => screen.getByRole('combobox', { name: 'Search' })

describe('autocomplete', () => {
  it('filters as the reader types and moves with the arrow keys', async () => {
    renderApps()
    await userEvent.type(field(), 'd')

    const group = await screen.findByRole('group', { name: 'Apps' })
    expect(
      within(group)
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual(['Delta', 'DolphiniOS'])

    await userEvent.keyboard('{ArrowDown}')
    const first = screen.getByRole('option', { name: 'Delta' })
    await waitFor(() => expect(first).toHaveAttribute('data-highlighted'))
    expect(field()).toHaveFocus()
    expect(field()).toHaveAttribute('aria-activedescendant', first.id)

    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(field()).toHaveValue('DolphiniOS')
  })

  it('closes on Escape and keeps the words', async () => {
    renderApps()
    await userEvent.type(field(), 'd')
    await screen.findByRole('listbox')
    await userEvent.keyboard('{Escape}')

    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
    expect(field()).toHaveValue('d')
    expect(field()).toHaveFocus()
  })

  it('renders its popup in a portal', async () => {
    renderApps()
    await userEvent.type(field(), 'd')
    const list = await screen.findByRole('listbox', { name: 'Suggestions' })

    expect(screen.getByTestId('host')).not.toContainElement(list)
    expect(document.querySelector('[data-slot="autocomplete-content"]')).toContainElement(list)
  })

  it('says so when nothing matches', async () => {
    renderApps()
    await userEvent.type(field(), 'zzz')

    expect(await screen.findByText('Nothing matched')).toBeInTheDocument()
  })

  it('is its field’s own input, as the group around it styles one', () => {
    renderApps({ name: 'q', defaultValue: 'delta' })

    expect(field()).toHaveAttribute('data-slot', 'input-group-control')
    expect(field()).toHaveAttribute('name', 'q')
    expect(field()).toHaveValue('delta')
    expect(field()).toHaveClass('border-0', 'bg-transparent')
  })

  it('asks for nothing more from its caller', async () => {
    const error = vi.spyOn(console, 'error')
    const warn = vi.spyOn(console, 'warn')
    renderApps()
    await userEvent.type(field(), 'd')
    await screen.findByRole('listbox')

    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })
})
