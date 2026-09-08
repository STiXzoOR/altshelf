import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Tabs, TabsList, TabsTrigger } from '../../src/components/tabs'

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
