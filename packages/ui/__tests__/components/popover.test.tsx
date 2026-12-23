import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger
} from '@altshelf/ui/components/popover'

const open = async () => {
  render(
    <>
      <div data-testid='host'>
        <Popover>
          <PopoverTrigger>Share</PopoverTrigger>
          <PopoverContent>
            <PopoverTitle>Share this app</PopoverTitle>
            <PopoverDescription>Anyone can open the link.</PopoverDescription>
            <button type='button'>Copy link</button>
          </PopoverContent>
        </Popover>
      </div>
      <button type='button'>Elsewhere</button>
    </>
  )
  await userEvent.click(screen.getByRole('button', { name: 'Share' }))
  return screen.findByRole('dialog', { name: 'Share this app' })
}

/** Passed on Base UI before the move to UI SDK (ADR 0049). */
describe('popover', () => {
  it('is named and described by its own words, outside the tree of its trigger', async () => {
    const popover = await open()

    expect(popover).toHaveAttribute('data-slot', 'popover-content')
    expect(popover).toHaveAccessibleDescription('Anyone can open the link.')
    expect(screen.getByTestId('host')).not.toContainElement(popover)
  })

  it('gives the focus to its first button, and back on Escape', async () => {
    await open()

    await waitFor(() => expect(screen.getByRole('button', { name: 'Copy link' })).toHaveFocus())
    await userEvent.keyboard('{Escape}')

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(screen.getByRole('button', { name: 'Share' })).toHaveFocus())
  })

  it('closes on a press outside it', async () => {
    await open()

    await userEvent.click(screen.getByRole('button', { name: 'Elsewhere' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
