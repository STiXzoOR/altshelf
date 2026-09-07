import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA, DELTA_BETA, DOLPHIN } from '@altshelf/constants/test-support/catalog'
import { AppRow } from '@/components/storefront/app-row'
import { render } from '../../helpers/render'

/**
 * One app, as a source offers it. The reason it sits on `Item` is the third assertion: the primitive's `render`
 * prop makes the row *be* the link, so there is no wrapper element between the row and its click target and no
 * second control nested inside the first.
 */

function rowIn(container: HTMLElement): HTMLElement {
  const row = container.querySelector('[data-slot="app-row"]')
  if (row === null) {
    throw new Error('no app row rendered')
  }
  return row as HTMLElement
}

describe('app-row', () => {
  it('is the link itself rather than a wrapper around one', () => {
    const view = render(<AppRow listing={DELTA} label='Get' href='/apps/delta' />)
    const link = screen.getByRole('link')

    expect(link).toBe(rowIn(view.container))
    expect(link.querySelector('a')).toBeNull()
  })

  it('is not a link at all when it goes nowhere', () => {
    const view = render(<AppRow listing={DELTA} label='Get' />)

    expect(screen.queryByRole('link')).toBeNull()
    expect(rowIn(view.container).tagName).toBe('DIV')
  })

  it('shows the name and the subtitle', () => {
    render(<AppRow listing={DELTA} label='Get' />)

    expect(screen.getByText('Delta')).toBeInTheDocument()
    expect(screen.getByText('Classic games, one app')).toBeInTheDocument()
  })

  it('falls back to the developer when the publisher gave no subtitle', () => {
    render(<AppRow listing={DOLPHIN} label='Get' />)

    expect(screen.getByText('OatmealDome')).toBeInTheDocument()
  })

  it('makes the name the page heading when the app is what the page is about', () => {
    render(<AppRow listing={DELTA} label='Get' heading />)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Delta')
  })

  it('carries the attributes the store switch and the filters read', () => {
    const view = render(<AppRow listing={DOLPHIN} label='Get' />)
    const row = rowIn(view.container)

    // No `data-stores`: the store is the server's to apply, and a row that reaches the page is in the store.
    expect(row.dataset.stores).toBeUndefined()
    expect(row.dataset.category).toBe('games')
    expect(row.dataset.name).toContain('dolphinios')
  })

  it('breaks a name that is one long word across its lines rather than cutting it at the column (2026-09-07)', () => {
    // At 320 a name beside a Beta badge had 36px, and "AltStore" was cut to "AltSt" with no ellipsis: a webkit box
    // clips a word it cannot break. `break-words` lets the clamp break it and end the last line with the ellipsis,
    // as apps.apple.com's truncation does.
    const view = render(<AppRow listing={DELTA} label='Get' href='/apps/delta' />)
    const compact = render(<AppRow listing={DELTA} label='Get' href='/apps/delta' compact />)

    expect(view.container.querySelector('[data-slot="app-row-name"]')).toHaveClass('break-words', 'line-clamp-2')
    expect(compact.container.querySelector('[data-slot="app-row-name"]')).toHaveClass('break-words', 'line-clamp-1')
  })

  it('takes the Get label as a prop rather than owning a string', () => {
    render(<AppRow listing={DELTA} label='Obtenir' />)

    expect(screen.getByText('Obtenir')).toBeInTheDocument()
  })

  it('renders that label as text rather than a second control inside the link', () => {
    // Luma's button base is `rounded-4xl` — 26px on a 32px control — so `buttonVariants` alone is the Get pill.
    // A `button` inside an `a` is invalid markup, and axe fails it as `nested-interactive`.
    const view = render(<AppRow listing={DELTA} label='Get' href='/apps/delta' />)

    expect(view.container.querySelector('button')).toBeNull()
    expect(view.container.querySelector('[data-slot="app-row-action"]')?.tagName).toBe('SPAN')
  })

  it('clips its words inside a shelf column rather than growing the column, and shows no ground on hover', () => {
    // A grid track sizes to its item's minimum, and a truncated line's minimum is the whole line: without
    // `min-w-0` a long subtitle widens the column and runs under the next. Neither store's row has a hover ground:
    // the View pill answers the pointer instead.
    const view = render(<AppRow listing={DELTA} label='View' href='/apps/delta' />)

    expect(rowIn(view.container)).toHaveClass('min-w-0', '[a]:hover:bg-transparent')
  })

  it('has no axe violations', async () => {
    const view = render(<AppRow listing={DELTA} label='Get' href='/apps/delta' />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })

  /** Milestone 4b: the small lockup (§19.6). */
  describe('as the small lockup', () => {
    it('says which build it is when the listing is a beta, and nothing otherwise', () => {
      render(<AppRow listing={DELTA_BETA} label='Get' betaLabel='Beta' />)
      expect(screen.getByText('Beta')).toBeInTheDocument()

      const plain = render(<AppRow listing={DELTA} label='Get' betaLabel='Beta' />)
      expect(plain.container.querySelector('[data-slot="app-row-badge"]')).toBeNull()
    })

    it('shows a rank before the icon when the shelf is ranked', () => {
      const view = render(<AppRow listing={DELTA} label='Get' rank={3} />)
      const rank = view.container.querySelector('[data-slot="app-row-rank"]')

      expect(rank).toHaveTextContent('3')
      expect(rank).toHaveClass('tabular-nums')
    })

    it('renders no rank slot when there is none', () => {
      const view = render(<AppRow listing={DELTA} label='Get' />)

      expect(view.container.querySelector('[data-slot="app-row-rank"]')).toBeNull()
    })

    it('sets the name at the row role and the pill as the App Store Get pill', () => {
      const view = render(<AppRow listing={DELTA} label='Get' href='/apps/delta' />)

      // §20.6: the name at title-3 semibold from `sm` — apps.apple.com's 15 on 20 — and iOS's 17 headline below,
      // clamped at two lines; the pill at the App Store's 32px.
      const name = view.container.querySelector('[data-slot="app-row-name"]')
      expect(name).toHaveClass('text-title-3', 'font-semibold', 'line-clamp-2')
      expect(name).not.toHaveClass('text-headline')
      // Beside a Beta badge the name wraps to its second line rather than being cut mid-word.
      expect(name).toHaveClass('min-w-0', 'flex-1')
      expect(name).not.toHaveClass('text-base', 'truncate')
      expect(view.container.querySelector('[data-slot="app-row-action"]')).toHaveClass(
        'rounded-full',
        'font-bold',
        'h-8',
        // `.button-container`'s 16px margin: the pill ends 16 in from the row's end, at 574 in a row of 300 to 653.
        'me-4'
      )
    })

    it('tints the pill rather than filling it: the key colour as its words on six per cent of itself, as every App Store pill is', () => {
      const view = render(<AppRow listing={DELTA} label='View' href='/apps/delta' />)
      const pill = view.container.querySelector('[data-slot="app-row-action"]')

      expect(pill).toHaveClass('bg-primary/6', 'text-primary')
      expect(pill).not.toHaveClass('bg-primary', 'text-primary-foreground')
    })

    it('draws the icon at 64px at every size with the App Store’s inset stroke, 16px from the words', () => {
      const view = render(<AppRow listing={DELTA} label='View' href='/apps/delta' />)

      expect(view.container.querySelector('[data-slot="app-icon"]')).toHaveClass(
        'size-16',
        'rounded-icon',
        'artwork-stroke'
      )
      expect(view.container.querySelector('[data-slot="app-icon"]')).not.toHaveClass('size-14', 'ring-1')
      expect(rowIn(view.container)).toHaveClass('gap-4')
      expect(rowIn(view.container)).not.toHaveClass('gap-3.5')
    })

    it("is apps.apple.com's bare lockup at every width: no hairline, no ground, no vertical padding", () => {
      const view = render(<AppRow listing={DELTA} label='View' href='/apps/delta' />)
      const body = view.container.querySelector('[data-slot="app-row-body"]')

      expect(body).not.toHaveClass('border-b', 'sm:border-0', 'py-3', 'sm:py-0')
      // The item primitive draws a 1px border that would make the row 66: the App Store's lockup is exactly 64.
      expect(view.container.querySelector('[data-slot="app-row"]')).toHaveClass(
        'rounded-none',
        'border-0',
        'px-0',
        'py-0'
      )
    })

    it('sets the second line at callout from sm, where apps.apple.com sets it at 12px, and iOS’s 13 below', () => {
      const view = render(<AppRow listing={DELTA} label='View' href='/apps/delta' />)
      const subtitle = view.container.querySelector('[data-slot="app-row-subtitle"]')

      expect(subtitle).toHaveClass('text-callout', 'text-muted-foreground', 'truncate')
      expect(subtitle).not.toHaveClass('text-sm', 'lg:text-xs')
    })

    it('sets a rank at title-1 in the secondary label, as the App Store numbers a ranked shelf', () => {
      const view = render(<AppRow listing={DELTA} label='View' rank={3} />)

      expect(view.container.querySelector('[data-slot="app-row-rank"]')).toHaveClass(
        'text-title-1',
        'font-semibold',
        'text-muted-foreground'
      )
    })

    it("shrinks to the App Store's 48px lockup when asked, for an event card's chin", () => {
      const view = render(<AppRow listing={DELTA} label='View' href='/apps/delta' compact />)

      expect(view.container.querySelector('[data-slot="app-icon"]')).toHaveAttribute('data-size', 'card')
      expect(view.container.querySelector('[data-slot="app-row"]')).toHaveClass('gap-4')
      // One line for the name, so the words fit the 48px beside the icon: the App Store's chin lockup is 48 tall.
      expect(view.container.querySelector('[data-slot="app-row-name"]')).toHaveClass('line-clamp-1')
    })

    it('sets the pill in sentence case at every width, as the web pill is', () => {
      const view = render(<AppRow listing={DELTA} label='View' href='/apps/delta' />)

      expect(view.container.querySelector('[data-slot="app-row-action"]')).not.toHaveClass(
        'uppercase',
        'sm:normal-case'
      )
    })
  })
})
