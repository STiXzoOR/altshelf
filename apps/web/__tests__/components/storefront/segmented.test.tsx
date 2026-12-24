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

  it('is a glass track with a raised thumb', () => {
    const view = render(<Segmented label='Trust' value='light' onValueChange={() => {}} options={OPTIONS} />)
    const track = view.container.querySelector('[data-slot="segmented"]') as HTMLElement
    const chosen = screen.getByRole('button', { pressed: true })

    expect(track).toHaveClass('material-glass', 'rounded-full')
    // One at a time: given several, `not.toHaveClass` passes as long as a single one is missing.
    for (const gone of ['bg-secondary', 'bg-muted', 'rounded-lg']) {
      expect(track, gone).not.toHaveClass(gone)
    }
    // No glass inside glass: the thumb is a solid fill (redesign §4.2, rule 2).
    expect(chosen.className.match(/material-[\w-]+/g)).toEqual(['material-thumb'])
    expect(chosen).toHaveClass('aria-pressed:material-thumb')
  })

  it('rounds every segment the same, inside the pill, and tells the chosen one by its weight too', () => {
    // The toggle group's own zero-spacing style rounds the first and last segment alone.
    const view = render(<Segmented label='Trust' value='all' onValueChange={() => {}} options={OPTIONS} />)

    expect(view.container.querySelector('[data-slot="segmented"]')).not.toHaveAttribute('data-spacing', '0')
    for (const segment of view.container.querySelectorAll('[data-slot="segmented-item"]')) {
      expect(segment).toHaveClass('rounded-full', 'text-callout', 'font-medium', 'aria-pressed:font-semibold')
    }
  })

  it('stands 42px tall, 36 on a desktop, and answers a finger over 44', () => {
    const view = render(<Segmented label='Trust' value='all' onValueChange={() => {}} options={OPTIONS} />)

    expect(view.container.querySelector('[data-slot="segmented"]')).toHaveClass('h-10.5', 'desktop:h-9')
    expect(view.container.querySelector('[data-slot="segmented-item"]')).toHaveClass(
      'relative',
      'h-full',
      'after:absolute',
      'after:-inset-y-1'
    )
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

    // A scroller clips at its own box, and glass casts 10px down with a blur of 30. It bleeds by the gutter on the
    // sides, so the control runs to the screen's edge as every strip does.
    expect(tray).toHaveClass(
      'overflow-x-auto',
      'no-scrollbar',
      '-mt-5',
      'pt-5',
      '-mb-10',
      'pb-10',
      '-mx-6.25',
      'px-6.25'
    )
    // Where there is room for every segment it is no scroller, and clips nothing.
    expect(tray).toHaveClass('md:m-0', 'md:p-0', 'md:overflow-visible')
    expect(tray.contains(group)).toBe(true)
    // The glass is as wide as its segments, and never narrower than the tray.
    expect(group).toHaveClass('w-max', 'min-w-full')
    expect(group).not.toHaveClass('w-full')
    // `flex-1` sets a zero basis, so `shrink-0` alone still lets five labels share the tray and overrun each
    // other: a segment grows from its own width instead.
    expect(view.container.querySelector('[data-slot="segmented-item"]')).toHaveClass('grow', 'shrink-0')
    expect(view.container.querySelector('[data-slot="segmented-item"]')).not.toHaveClass('flex-1')
  })

  it('on a panel is a solid track with no material and no bleed, because the panel is glass and has its own padding', () => {
    const view = render(
      <Segmented label='Appearance' value='light' surface='panel' onValueChange={() => {}} options={OPTIONS} />
    )
    const track = view.container.querySelector('[data-slot="segmented"]') as HTMLElement
    const tray = view.container.querySelector('[data-slot="segmented-tray"]') as HTMLElement

    expect(track).toHaveClass('bg-secondary', 'rounded-full', 'h-10.5')
    expect(track.className).not.toMatch(/(^|\s)material-/)
    // It still scrolls where the segments do not fit; it casts nothing that a scroller would clip.
    expect(tray).toHaveClass('overflow-x-auto', 'no-scrollbar')
    expect(tray.className).not.toMatch(/(^|[\s:])-?m[xtb]-/)
    // A segment answers a finger 1px beyond the track, and a scroller with no room for that scrolls by it.
    expect(tray).toHaveClass('py-px')
    expect(screen.getByRole('group', { name: 'Appearance' }).parentElement).toBe(tray)
  })

  it('has no rows variant', () => {
    const view = render(
      // @ts-expect-error — the variant is gone: a list of choices is the settings sheet's radio group
      <Segmented label='Store' value='system' onValueChange={vi.fn()} options={OPTIONS} variant='rows' />
    )

    expect(view.container.querySelector('[data-slot="segmented"]')).toHaveClass('material-glass')
    expect(view.container.querySelector('[data-variant="rows"]')).toBeNull()
  })

  it('has no axe violations', async () => {
    const view = render(<Segmented label='Appearance' value='system' onValueChange={vi.fn()} options={OPTIONS} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
