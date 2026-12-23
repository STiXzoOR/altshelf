import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Button } from '@altshelf/ui/components/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@altshelf/ui/components/tooltip'

/** jsdom has neither, and a popup placed beside its trigger asks for both. */
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Element.prototype.getAnimations ??= () => []
})

const settings = (onClick = vi.fn()) =>
  render(
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger render={<Button aria-label='Settings' onClick={onClick} />}>gear</TooltipTrigger>
        <TooltipContent side='right'>Open the settings</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )

const tip = () => document.querySelector('[data-slot="tooltip-content"]')

describe('tooltip', () => {
  it('shows its words when the pointer rests on the trigger, and not before', async () => {
    settings()

    expect(tip()?.hasAttribute('data-open') ?? false).toBe(false)
    await userEvent.hover(screen.getByRole('button', { name: 'Settings' }))

    await waitFor(() => expect(tip()).toHaveAttribute('data-open'))
    expect(tip()).toHaveTextContent('Open the settings')
    expect(tip()).toHaveClass('bg-foreground')
  })

  it('shows its words when the keyboard reaches the trigger, and Escape puts them away', async () => {
    settings()

    await userEvent.tab()
    await waitFor(() => expect(tip()).toHaveAttribute('data-open'))
    await userEvent.keyboard('{Escape}')

    await waitFor(() => expect(tip()?.hasAttribute('data-open') ?? false).toBe(false))
    expect(screen.getByRole('button', { name: 'Settings' })).toHaveFocus()
  })

  it('leaves the trigger working', async () => {
    const onClick = vi.fn()
    settings(onClick)

    await act(async () => screen.getByRole('button', { name: 'Settings' }).click())

    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
