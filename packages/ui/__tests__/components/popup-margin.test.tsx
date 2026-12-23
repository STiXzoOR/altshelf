import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@altshelf/ui/components/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@altshelf/ui/components/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@altshelf/ui/components/tooltip'

/**
 * How near the screen's edge a popup may come: 5px, as it was on Base UI, where UI SDK's own default is 8.
 *
 * jsdom lays nothing out, so every box is empty and at the origin, and the screen is given a height here. What is left
 * for a popup under its trigger is then the screen less the 4px it hangs below and the margin it keeps.
 */
const SCREEN = 768
const OFFSET = 4

beforeEach(() => {
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(SCREEN)
})

afterEach(() => {
  vi.restoreAllMocks()
})

const room = (slot: string) =>
  document.querySelector<HTMLElement>(`[data-slot="${slot}"]`)?.style.getPropertyValue('--available-height')

it('a popover keeps 5px from the edge, and what it is told to', async () => {
  render(
    <>
      <Popover>
        <PopoverTrigger>Near</PopoverTrigger>
        <PopoverContent data-slot='near'>words</PopoverContent>
      </Popover>
      <Popover>
        <PopoverTrigger>Far</PopoverTrigger>
        <PopoverContent data-slot='far' collisionPadding={20}>
          words
        </PopoverContent>
      </Popover>
    </>
  )

  await userEvent.click(screen.getByRole('button', { name: 'Near' }))
  await waitFor(() => expect(room('near')).toBe(`${SCREEN - OFFSET - 5}px`))
  await userEvent.click(screen.getByRole('button', { name: 'Far' }))
  await waitFor(() => expect(room('far')).toBe(`${SCREEN - OFFSET - 20}px`))
})

it('a menu keeps 5px from the edge', async () => {
  render(
    <DropdownMenu>
      <DropdownMenuTrigger>Store</DropdownMenuTrigger>
      <DropdownMenuContent>words</DropdownMenuContent>
    </DropdownMenu>
  )

  await userEvent.click(screen.getByRole('button', { name: 'Store' }))

  await waitFor(() => expect(room('dropdown-menu-content')).toBe(`${SCREEN - OFFSET - 5}px`))
})

it('a tooltip keeps 5px from the edge, and its arrow 5px from its corner', async () => {
  render(
    <Tooltip delay={0}>
      <TooltipTrigger>Settings</TooltipTrigger>
      <TooltipContent side='bottom'>words</TooltipContent>
    </Tooltip>
  )

  await userEvent.hover(screen.getByRole('button', { name: 'Settings' }))

  await waitFor(() => expect(room('tooltip-content')).toBe(`${SCREEN - OFFSET - 5}px`))
  const tooltip = document.querySelector<HTMLElement>('[data-slot="tooltip-content"]')
  expect(tooltip?.style.getPropertyValue('--arrow-offset')).toBe('5px')
})
