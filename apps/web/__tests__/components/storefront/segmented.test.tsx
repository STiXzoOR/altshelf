import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { Segmented } from '@/components/storefront/segmented'
import { render } from '../../helpers/render'

/**
 * The shared shell behind the store switch and the theme toggle. It is a UI SDK toggle group, which is where the
 * roving focus and the arrow keys come from — the Astro original hand-rolled `role="radiogroup"` on plain buttons
 * and supported no keyboard navigation at all.
 */

const OPTIONS = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' }
] as const

describe('segmented', () => {
  it('is a named group, so a reader knows what it chooses between', () => {
    render(<Segmented label='Appearance' value='system' onValueChange={vi.fn()} options={OPTIONS} />)

    expect(screen.getByRole('group', { name: 'Appearance' })).toBeInTheDocument()
  })

  it('shows exactly one option chosen at a time', () => {
    render(<Segmented label='Appearance' value='light' onValueChange={vi.fn()} options={OPTIONS} />)

    const pressed = screen.getAllByRole('button').filter((button) => button.getAttribute('aria-pressed') === 'true')

    expect(pressed).toHaveLength(1)
    expect(pressed[0]).toHaveAccessibleName('Light')
  })

  it('reports the choice a reader made', async () => {
    const onValueChange = vi.fn()

    render(<Segmented label='Appearance' value='system' onValueChange={onValueChange} options={OPTIONS} />)
    await userEvent.click(screen.getByRole('button', { name: 'Dark' }))

    expect(onValueChange).toHaveBeenCalledWith('dark')
  })

  it('keeps the current choice when a reader presses it again', async () => {
    // A toggle group can empty itself. A segmented control cannot: something is always selected.
    const onValueChange = vi.fn()

    render(<Segmented label='Appearance' value='dark' onValueChange={onValueChange} options={OPTIONS} />)
    await userEvent.click(screen.getByRole('button', { name: 'Dark' }))

    expect(onValueChange).toHaveBeenCalledWith('dark')
  })

  it('moves between options with the arrow keys, which the original could not', async () => {
    const onValueChange = vi.fn()

    render(<Segmented label='Appearance' value='system' onValueChange={onValueChange} options={OPTIONS} />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}')

    expect(screen.getByRole('button', { name: 'Light' })).toHaveFocus()
  })

  it('rounds every segment the same, inside a group one step rounder, as the iOS control is', () => {
    // The toggle group's own zero-spacing style rounds the first and last segment at 3xl, which left "All" a
    // pill inside a rounded-lg tray. Every segment is rounded-md and the tray rounded-lg.
    const view = render(<Segmented label='Trust' value='all' onValueChange={() => {}} options={OPTIONS} />)
    const group = view.container.querySelector('[data-slot="segmented"]') as HTMLElement
    const segments = [...view.container.querySelectorAll('[data-slot="segmented-item"]')]

    // apps.apple.com's segmented control (§20.6): a 30px pill on the secondary fill, the chosen segment the raised
    // thumb of redesign §4.2, the words at body semibold.
    expect(group).toHaveClass('rounded-full', 'bg-secondary', 'p-0.5')
    expect(group).not.toHaveClass('rounded-lg', 'bg-muted')
    expect(group).not.toHaveAttribute('data-spacing', '0')
    for (const segment of segments) {
      expect(segment).toHaveClass('rounded-full', 'h-7.5', 'text-body', 'font-semibold', 'aria-pressed:material-thumb')
      // One at a time: given several, `not.toHaveClass` passes as long as a single one is missing. The card is opaque
      // in dark and darker than the track, and the thumb brings its own shadow.
      for (const gone of ['rounded-md', 'h-7', 'text-sm', 'aria-pressed:bg-card', 'aria-pressed:shadow-sm']) {
        expect(segment, gone).not.toHaveClass(gone)
      }
    }
  })

  it('keeps the focus ring on the chosen segment, which is where a keyboard lands', () => {
    render(<Segmented label='Appearance' value='system' onValueChange={() => {}} options={OPTIONS} />)
    const chosen = screen.getByRole('button', { pressed: true })

    // The thumb writes its depth into the list the ring writes, so the two paint together (`stylesheet.test.ts`). A
    // `shadow-*` or a `ring-0` for the pressed state would take the place of one of them.
    expect(chosen).toHaveClass('aria-pressed:material-thumb', 'focus-visible:ring-[3px]', 'focus-visible:ring-ring/30')
    expect(chosen.className).not.toMatch(/aria-pressed:(\S+:)?(ring|shadow)-/)
  })

  it('scrolls in a tray on a phone rather than squeezing five segments into one word, and the tray clips no shadow', () => {
    const view = render(<Segmented label='Trust' value='all' onValueChange={() => {}} options={OPTIONS} />)
    const group = view.container.querySelector('[data-slot="segmented"]') as HTMLElement
    const tray = view.container.querySelector('[data-slot="segmented-tray"]') as HTMLElement

    // The scroller is a tray around the control, bled by the chosen segment's shadow — 12 below, and by the
    // gutter on a phone so the control runs to the screen's edge — because a scroller clips at its own box and
    // the control's 2px of padding cannot hold the thumb’s 2px 8px shadow (2026-09-07).
    expect(tray).toHaveClass(
      'overflow-x-auto',
      'no-scrollbar',
      '-my-3',
      'py-3',
      '-mx-6.25',
      'px-6.25',
      'sm:-mx-2.5',
      'sm:px-2.5'
    )
    expect(tray.contains(group)).toBe(true)
    expect(group).not.toHaveClass('overflow-x-auto')
    // `flex-1` sets a zero basis, so `shrink-0` alone still lets five labels share the tray and overrun each
    // other: a segment grows from its own width instead.
    expect(view.container.querySelector('[data-slot="segmented-item"]')).toHaveClass('grow', 'shrink-0')
    expect(view.container.querySelector('[data-slot="segmented-item"]')).not.toHaveClass('flex-1')
  })

  it('renders the sidebar shape from the same component', () => {
    const view = render(
      <Segmented label='Store' value='system' onValueChange={vi.fn()} options={OPTIONS} variant='rows' />
    )

    expect(view.container.querySelector('[data-slot="segmented"]')).toHaveAttribute('data-variant', 'rows')
  })

  it('has no axe violations', async () => {
    const view = render(<Segmented label='Appearance' value='system' onValueChange={vi.fn()} options={OPTIONS} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
