import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@altshelf/ui/components/dropdown-menu'

const open = async (onValueChange = vi.fn()) => {
  render(
    <div data-testid='host'>
      <DropdownMenu>
        <DropdownMenuTrigger>Store</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuRadioGroup value='pal' onValueChange={onValueChange}>
            <DropdownMenuRadioItem value='pal'>AltStore PAL</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value='classic'>AltStore Classic</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
  screen.getByRole('button', { name: 'Store' }).focus()
  await userEvent.keyboard('{Enter}')
  return screen.findByRole('menu')
}

/** Passed on Base UI before the move to UI SDK (ADR 0049). */
describe('dropdown menu', () => {
  it('opens from the keyboard onto a menu outside the tree of its trigger', async () => {
    const menu = await open()

    expect(menu).toHaveAttribute('data-slot', 'dropdown-menu-content')
    expect(screen.getByTestId('host')).not.toContainElement(menu)
    await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true))
  })

  it('says which of a set is chosen, and draws its tick under a slot of its own', async () => {
    await open()

    const [chosen, other] = screen.getAllByRole('menuitemradio')
    expect(chosen).toBeChecked()
    expect(chosen).toHaveAttribute('data-slot', 'dropdown-menu-radio-item')
    expect(chosen!.querySelector('[data-slot="dropdown-menu-radio-item-indicator"] svg')).toBeInTheDocument()
    expect(other).not.toBeChecked()
    expect(other!.querySelector('svg')).not.toBeInTheDocument()
  })

  it('goes to an item by its first letters, and Enter chooses it', async () => {
    const onValueChange = vi.fn()
    await open(onValueChange)

    await userEvent.keyboard('altstore c')
    await waitFor(() => expect(screen.getByRole('menuitemradio', { name: 'AltStore Classic' })).toHaveFocus())
    await userEvent.keyboard('{Enter}')

    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['classic'])
  })

  it('closes on Escape and gives the focus back', async () => {
    await open()

    await userEvent.keyboard('{Escape}')

    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    await waitFor(() => expect(screen.getByRole('button', { name: 'Store' })).toHaveFocus())
  })

  it('has plain items, ticked ones, and groups with a name', async () => {
    const onClick = vi.fn()
    const onCheckedChange = vi.fn()
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>More</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuGroup>
            <DropdownMenuLabel>Show</DropdownMenuLabel>
            <DropdownMenuCheckboxItem checked onCheckedChange={onCheckedChange}>
              Betas
            </DropdownMenuCheckboxItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant='destructive' onClick={onClick}>
            Forget
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )

    await userEvent.click(screen.getByRole('button', { name: 'More' }))
    expect(await screen.findByRole('group', { name: 'Show' })).toBeInTheDocument()
    expect(screen.getByRole('separator')).toHaveAttribute('data-slot', 'dropdown-menu-separator')
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Betas' }))
    expect(onCheckedChange.mock.calls.map(([checked]) => checked)).toEqual([false])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Forget' }))

    expect(onClick).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
  })
})
