import { GameController03Icon, InternetAntenna02Icon, Layers01Icon, News01Icon } from '@hugeicons/core-free-icons'
import { screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { TabBar } from '@/components/storefront/tab-bar'
import { render } from '../../helpers/render'

/**
 * iOS 26's floating tab bar (redesign §7.1): a glass capsule of four destinations with Search as a round button of its
 * own beside it, at the foot of an iPhone and across the top of an iPad.
 */
const TABS = [
  { href: '/', label: 'Today', icon: News01Icon, current: false },
  { href: '/apps', label: 'Apps', icon: Layers01Icon, current: true },
  { href: '/games', label: 'Games', icon: GameController03Icon, current: false },
  { href: '/sources', label: 'Sources', icon: InternetAntenna02Icon, current: false }
]

const SEARCH = { href: '/search', label: 'Search', current: false }

const slot = (view: ReturnType<typeof render>, name: string) =>
  view.container.querySelector<HTMLElement>(`[data-slot="${name}"]`)

describe('tab-bar', () => {
  it('is one navigation landmark named by its label', () => {
    render(<TabBar placement='bottom' tabs={TABS} search={SEARCH} label='Tabs' />)

    expect(screen.getAllByRole('navigation')).toEqual([screen.getByRole('navigation', { name: 'Tabs' })])
  })

  it('marks the current tab and only it', () => {
    const view = render(<TabBar placement='bottom' tabs={TABS} search={SEARCH} label='Tabs' />)

    expect([...view.container.querySelectorAll('[aria-current="page"]')]).toEqual([
      screen.getByRole('link', { name: 'Apps' })
    ])
  })

  it('says the current tab in the weight of its word and the colour of its glyph', () => {
    // The key colour is short of AA as a word on glass, so the word stays the label colour (the plan's amendment 38).
    render(<TabBar placement='bottom' tabs={TABS} search={SEARCH} label='Tabs' />)
    const current = screen.getByRole('link', { name: 'Apps' })
    const other = screen.getByRole('link', { name: 'Games' })

    expect(current).toHaveClass('font-semibold', 'text-foreground')
    expect(current.querySelector('svg')).toHaveClass('text-primary')
    expect(other).toHaveClass('font-medium', 'text-foreground')
    expect(other.querySelector('svg')).not.toHaveClass('text-primary')
  })

  it('renders search as its own round button beside the capsule, not as a fifth tab', () => {
    const view = render(
      <TabBar
        placement='bottom'
        tabs={TABS.map((tab) => ({ ...tab, current: false }))}
        search={{ ...SEARCH, current: true }}
        label='Tabs'
      />
    )
    const search = screen.getByRole('link', { name: 'Search' })

    expect(within(slot(view, 'tab-bar-tabs') as HTMLElement).getAllByRole('link')).toHaveLength(4)
    expect(slot(view, 'tab-bar-tabs')).not.toContainElement(search)
    expect(search).toHaveAttribute('aria-current', 'page')
    expect(search).toHaveAttribute('href', '/search')
    expect(search).toHaveClass('size-15.5', 'rounded-full')
  })

  it('floats at the foot, over the safe area, at the bottom placement', () => {
    const view = render(<TabBar placement='bottom' tabs={TABS} search={SEARCH} label='Tabs' />)
    const bar = slot(view, 'tab-bar')

    expect(bar).toHaveAttribute('data-placement', 'bottom')
    // 14px over a square screen's foot, and 8 into the home indicator's 34, where iOS draws it. The sides are the
    // page's gutter, which has a notch in it.
    expect(bar).toHaveClass(
      'fixed',
      'inset-x-(--gutter)',
      'bottom-[max(var(--spacing)*3.5,calc(env(safe-area-inset-bottom)-var(--spacing)*2))]'
    )
    expect(slot(view, 'tab-bar-toggle')).toBeNull()
  })

  it('keeps its size at the foot while the reader’s text grows, and its words stop at 12px', () => {
    const view = render(<TabBar placement='bottom' tabs={TABS} search={SEARCH} label='Tabs' />)

    // Every length in it is a multiple of `--spacing`, which follows the text on an iPhone and would push the last tabs
    // off the screen. 12px is the largest at which "Quellen" fits a quarter of the capsule on a 320px phone.
    expect(slot(view, 'tab-bar')).toHaveClass('[--spacing:min(0.25rem*var(--rem-scale),4px)]')
    expect(slot(view, 'tab-bar-tab')).toHaveClass('text-[length:min(0.625rem*var(--rem-scale),12px)]')
  })

  it('has a shadow at the foot that ends inside the screen, which is where a fixed box is cut', () => {
    const view = render(<TabBar placement='bottom' tabs={TABS} search={SEARCH} label='Tabs' />)

    // 2 down and 12 of blur: the 14px under the bar. Safari's toolbar begins there, with the page going on beneath it.
    expect(slot(view, 'tab-bar')).toHaveClass('[--material-drop:2px_12px]')
  })

  it('sits centred at the top at the top placement, with the sidebar toggle at its start', () => {
    const view = render(
      <TabBar
        placement='top'
        tabs={TABS}
        search={SEARCH}
        label='Tabs'
        sidebarToggle={<button type='button'>Show sidebar</button>}
      />
    )
    const bar = slot(view, 'tab-bar')

    expect(bar).toHaveClass(
      'fixed',
      'inset-x-0',
      'justify-center',
      'top-[max(var(--spacing)*5,env(safe-area-inset-top))]'
    )
    expect(bar?.firstElementChild).toBe(slot(view, 'tab-bar-toggle'))
    expect(slot(view, 'tab-bar-toggle')).toContainElement(screen.getByRole('button', { name: 'Show sidebar' }))
  })

  it('leaves the page beside the top bar to the pointer', () => {
    const view = render(<TabBar placement='top' tabs={TABS} search={SEARCH} label='Tabs' />)

    expect(slot(view, 'tab-bar')).toHaveClass('pointer-events-none', '*:pointer-events-auto')
  })

  it('draws its tabs as words alone at the top, where an iPad has them', () => {
    const view = render(<TabBar placement='top' tabs={TABS} search={SEARCH} label='Tabs' />)

    expect(slot(view, 'tab-bar-tabs')?.querySelector('svg')).toBeNull()
    expect(screen.getByRole('link', { name: 'Apps' })).toHaveClass('text-body')
  })

  for (const placement of ['bottom', 'top'] as const) {
    it(`draws the capsule and the search circle in glass, and the selected pill as a fill inside it, never glass on glass: ${placement}`, () => {
      const view = render(<TabBar placement={placement} tabs={TABS} search={SEARCH} label='Tabs' />)
      const selection = slot(view, 'tab-bar-selection')

      // The bars' own glass: `material-glass` leaves the current glyph at 1.9:1 over a black page.
      expect(slot(view, 'tab-bar-tabs')).toHaveClass('material-bar', 'rounded-full')
      expect(slot(view, 'tab-bar-search')).toHaveClass('material-bar', 'rounded-full')
      expect(slot(view, 'tab-bar-tabs')).toContainElement(selection)
      expect(selection).toHaveClass('bg-foreground/10')
      expect(selection?.className).not.toMatch(/material-|backdrop-/)
      expect(view.container.querySelectorAll('[data-slot="tab-bar-selection"]')).toHaveLength(1)
    })

    it(`gives every destination 44px and a focus ring: ${placement}`, () => {
      render(<TabBar placement={placement} tabs={TABS} search={SEARCH} label='Tabs' />)

      for (const link of screen.getAllByRole('link')) {
        expect(link).toHaveClass('focus-visible:ring-3')
      }
      // 54px at the foot; 40 drawn and 44 to the finger at the top.
      expect(screen.getByRole('link', { name: 'Games' })).toHaveClass(
        ...(placement === 'bottom' ? ['h-13.5'] : ['h-10', 'after:absolute', 'after:-inset-y-0.5'])
      )
      expect(screen.getByRole('link', { name: 'Search' })).toHaveClass(placement === 'bottom' ? 'size-15.5' : 'size-12')
    })

    it(`has no axe violations: ${placement}`, async () => {
      const view = render(<TabBar placement={placement} tabs={TABS} search={SEARCH} label='Tabs' />)
      const results = await axe(view.container)

      expect(results.violations.map((violation) => violation.id)).toEqual([])
    })
  }

  it('the selection pill morphs between tabs', () => {
    const view = render(<TabBar placement='bottom' tabs={TABS} search={SEARCH} label='Tabs' />)

    expect(slot(view, 'tab-bar-selection')).toHaveClass(
      '[view-transition-name:tab-selection]',
      'motion-reduce:transition-none'
    )
  })

  it('stays where it is while the page slides, by a name on each piece of its glass and none around them', () => {
    // A name makes a group of what it is on, and glass inside a group frosts nothing.
    const view = render(<TabBar placement='top' tabs={TABS} search={SEARCH} label='Tabs' />)

    expect(slot(view, 'tab-bar-tabs')).toHaveClass(
      'pushed:[view-transition-name:tab-bar]',
      '[view-transition-class:bar]'
    )
    expect(slot(view, 'tab-bar-search')).toHaveClass(
      'pushed:[view-transition-name:tab-search]',
      '[view-transition-class:bar]'
    )
    expect(slot(view, 'tab-bar')?.className).not.toContain('view-transition')
  })

  it('is server-rendered: no hooks', () => {
    const source = readFileSync(join(import.meta.dirname, '../../../components/storefront/tab-bar.tsx'), 'utf8')

    expect(source).not.toContain("'use client'")
    expect(source).not.toMatch(/\buse[A-Z]\w*\(/)
  })
})
