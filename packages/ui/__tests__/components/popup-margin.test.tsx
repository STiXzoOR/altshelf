import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@altshelf/ui/components/dropdown-menu'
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

/** Named, because a table of literals would give its empty row an `undefined` that the components refuse. */
interface Margins {
  collisionPadding?: number
  arrowPadding?: number
}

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

it.each<[string, Margins, number]>([
  ['5px', {}, 5],
  ['what it is told to', { collisionPadding: 20 }, 20]
])('a menu keeps %s from the edge', async (_margin, props, padding) => {
  render(
    <DropdownMenu>
      <DropdownMenuTrigger>Store</DropdownMenuTrigger>
      <DropdownMenuContent {...props}>words</DropdownMenuContent>
    </DropdownMenu>
  )

  await userEvent.click(screen.getByRole('button', { name: 'Store' }))

  await waitFor(() => expect(room('dropdown-menu-content')).toBe(`${SCREEN - OFFSET - padding}px`))
})

it('a submenu keeps 5px from the edge, above it and below, since it opens to the side', async () => {
  render(
    <DropdownMenu>
      <DropdownMenuTrigger>Store</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>More</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem>AltStore Classic</DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  screen.getByRole('button', { name: 'Store' }).focus()
  await userEvent.keyboard('{Enter}')
  await waitFor(() => expect(screen.getByRole('menuitem', { name: 'More' })).toHaveFocus())
  await userEvent.keyboard('{ArrowRight}')

  await waitFor(() => expect(room('dropdown-menu-sub-content')).toBe(`${SCREEN - 5 * 2}px`))
})

it.each<[string, Margins, number, number]>([
  ['5px from the edge, and its arrow 5px from its corner', {}, 5, 5],
  ['what it is told to, and so does its arrow', { collisionPadding: 20, arrowPadding: 12 }, 20, 12]
])('a tooltip keeps %s', async (_margin, props, padding, arrow) => {
  render(
    <Tooltip delay={0}>
      <TooltipTrigger>Settings</TooltipTrigger>
      <TooltipContent side='bottom' {...props}>
        words
      </TooltipContent>
    </Tooltip>
  )

  await userEvent.hover(screen.getByRole('button', { name: 'Settings' }))

  await waitFor(() => expect(room('tooltip-content')).toBe(`${SCREEN - OFFSET - padding}px`))
  const tooltip = document.querySelector<HTMLElement>('[data-slot="tooltip-content"]')
  expect(tooltip?.style.getPropertyValue('--arrow-offset')).toBe(`${arrow}px`)
})
