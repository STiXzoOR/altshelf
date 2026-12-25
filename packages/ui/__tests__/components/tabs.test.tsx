import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../src/components/tabs'

/**
 * The registry's inactive tab is the foreground at sixty per cent. On ADR 0042's tokens the foreground already
 * carries an alpha — black at .88 — so the two compound to .53 and the label falls to 4.2 on the muted track, under
 * AA. `apps.apple.com`'s `.segment` sets no colour of its own: an unselected segment inherits the primary label,
 * and only the selected one paints white under it. `docs/ui-drift/tabs.md` records the divergence.
 */
describe('a tab that is not selected', () => {
  it('keeps the primary label colour, as the App Store’s unselected segment does', () => {
    render(
      <Tabs defaultValue='iphone'>
        <TabsList>
          <TabsTrigger value='iphone'>iPhone</TabsTrigger>
          <TabsTrigger value='ipad'>iPad</TabsTrigger>
        </TabsList>
      </Tabs>
    )

    const inactive = screen.getByRole('tab', { name: 'iPad' })
    expect(inactive).toHaveClass('text-foreground')
    expect(inactive).not.toHaveClass('text-foreground/60')
  })
})

/** Passed on Base UI before the move to UI SDK (ADR 0049): what a set of tabs promises whatever is underneath. */
describe('the tabs', () => {
  const devices = (onValueChange = vi.fn()) =>
    render(
      <Tabs defaultValue='iphone' onValueChange={onValueChange}>
        <TabsList aria-label='Device'>
          <TabsTrigger value='iphone'>iPhone</TabsTrigger>
          <TabsTrigger value='ipad'>iPad</TabsTrigger>
        </TabsList>
        <TabsContent value='iphone'>Phone shots</TabsContent>
        <TabsContent value='ipad'>Tablet shots</TabsContent>
      </Tabs>
    )

  it('name their list, and the panel is named by its tab', () => {
    devices()

    expect(screen.getByRole('tablist', { name: 'Device' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'iPhone' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel', { name: 'iPhone' })).toHaveTextContent('Phone shots')
  })

  it('show the panel of the tab that is pressed', async () => {
    const onValueChange = vi.fn()
    devices(onValueChange)

    await userEvent.click(screen.getByRole('tab', { name: 'iPad' }))

    expect(onValueChange.mock.calls[0]?.[0]).toBe('ipad')
    expect(screen.getByRole('tabpanel', { name: 'iPad' })).toHaveTextContent('Tablet shots')
    expect(screen.queryByText('Phone shots')).not.toBeInTheDocument()
  })

  it('say which one is chosen in the attribute its classes read', () => {
    devices()

    const [chosen, other] = screen.getAllByRole('tab')
    expect(chosen).toHaveAttribute('data-selected')
    expect(chosen).toHaveClass('data-selected:bg-background')
    expect(other).not.toHaveAttribute('data-selected')
  })

  it('move with the arrow keys, and wait for Enter to change the panel', async () => {
    devices()

    await userEvent.tab()
    expect(screen.getByRole('tab', { name: 'iPhone' })).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'iPad' })).toHaveFocus()
    expect(screen.getByRole('tab', { name: 'iPad' })).toHaveAttribute('aria-selected', 'false')
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('tab', { name: 'iPad' })).toHaveAttribute('aria-selected', 'true')
  })

  it('carry the registry’s slots and the direction they run in', () => {
    const view = devices()

    for (const slot of ['tabs', 'tabs-list', 'tabs-trigger', 'tabs-content']) {
      expect(view.container.querySelector(`[data-slot="${slot}"]`)).toBeInTheDocument()
    }
    expect(view.container.querySelector('[data-slot="tabs"]')).toHaveAttribute('data-orientation', 'horizontal')
  })
})
