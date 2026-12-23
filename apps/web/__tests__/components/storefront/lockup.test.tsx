import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import type { Listing } from '@altshelf/constants/catalog'
import { type Label, LABELS } from '@altshelf/constants/labels'
import { DELTA, DELTA_BETA, DOLPHIN, LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import { Lockup } from '@/components/storefront/lockup'
import { render } from '../../helpers/render'

/**
 * One app as one row, on every page (redesign §6). The row is the link itself, so nothing pressable may stand inside
 * it: an action is its sibling, and so is what lifts the blur on a mature icon.
 */
const labelled = (labels: readonly Label[]): Listing => ({ ...DELTA, app: { ...DELTA.app, labels } })

const MATURE: Listing = { ...DELTA, app: { ...DELTA.app, labels: ['mature'], sensitive: true } }

function slotIn(container: HTMLElement, slot: string): HTMLElement {
  const part = container.querySelector(`[data-slot="${slot}"]`)
  if (part === null) {
    throw new Error(`no ${slot} rendered`)
  }
  return part as HTMLElement
}

describe('lockup', () => {
  it('is the link itself rather than a wrapper around one', () => {
    const view = render(<Lockup listing={DELTA} size={56} pill='View' labelWords={LABEL_WORDS} href='/apps/delta' />)
    const link = screen.getByRole('link')

    expect(link).toBe(slotIn(view.container, 'lockup'))
    expect(link).toHaveAttribute('href', '/apps/delta')
    expect(link.querySelector('a')).toBeNull()
  })

  it('is not a link at all when it goes nowhere', () => {
    const view = render(<Lockup listing={DELTA} size={56} labelWords={LABEL_WORDS} />)

    expect(screen.queryByRole('link')).toBeNull()
    expect(slotIn(view.container, 'lockup').tagName).toBe('DIV')
  })

  it('shows the name and the subtitle, or the developer when the publisher gave no subtitle', () => {
    render(<Lockup listing={DELTA} size={56} labelWords={LABEL_WORDS} />)
    expect(screen.getByText('Delta')).toBeInTheDocument()
    expect(screen.getByText('Classic games, one app')).toBeInTheDocument()

    render(<Lockup listing={DOLPHIN} size={56} labelWords={LABEL_WORDS} />)
    expect(screen.getByText('OatmealDome')).toBeInTheDocument()
  })

  it('makes the name the page heading when the app is what the page is about', () => {
    render(<Lockup listing={DELTA} size={64} labelWords={LABEL_WORDS} heading />)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Delta')
  })

  it('carries the attributes the filters read', () => {
    const view = render(<Lockup listing={DOLPHIN} size={56} labelWords={LABEL_WORDS} />)
    const row = slotIn(view.container, 'lockup')

    expect(row.dataset['category']).toBe('games')
    expect(row.dataset['name']).toContain('dolphinios')
    expect(row.dataset['kinds']).toBe(DOLPHIN.kinds.join(' '))
  })

  it('ends a long name in an ellipsis, one long word included, and never widens its column', () => {
    // At 320 "AltStore" beside a badge was cut to "AltSt" with no ellipsis: a webkit box clips a word it cannot break.
    // A grid track sizes to its item's minimum, and an unwrapped line's minimum is the whole line.
    const view = render(<Lockup listing={DELTA} size={56} labelWords={LABEL_WORDS} href='/apps/delta' />)

    expect(slotIn(view.container, 'lockup-name')).toHaveClass('break-words', 'line-clamp-1')
    expect(slotIn(view.container, 'lockup')).toHaveClass('min-w-0')
    expect(slotIn(view.container, 'lockup-body')).toHaveClass('min-w-0')
  })

  it('has no ground of its own under the pointer', () => {
    const view = render(<Lockup listing={DELTA} size={56} labelWords={LABEL_WORDS} href='/apps/delta' />)

    expect(slotIn(view.container, 'lockup')).toHaveClass('[a]:hover:bg-transparent', 'rounded-none', 'border-0')
  })

  it('sets the name at the row role and the line under it at callout, two lines in a list and one in a card', () => {
    const list = render(<Lockup listing={DELTA} size={56} labelWords={LABEL_WORDS} />)
    expect(slotIn(list.container, 'lockup-name')).toHaveClass('text-title-3', 'font-semibold')
    expect(slotIn(list.container, 'lockup-subtitle')).toHaveClass(
      'text-callout',
      'text-muted-foreground',
      'line-clamp-2'
    )
    list.unmount()

    const card = render(<Lockup listing={DELTA} size={48} labelWords={LABEL_WORDS} />)
    expect(slotIn(card.container, 'lockup-subtitle')).toHaveClass('line-clamp-1')
  })

  it('shows a rank after the icon when the shelf is ranked, and nothing when it is not', () => {
    const ranked = render(<Lockup listing={DELTA} size={56} labelWords={LABEL_WORDS} rank={3} />)
    const rank = slotIn(ranked.container, 'lockup-rank')

    expect(rank).toHaveTextContent('3')
    expect(rank).toHaveClass('tabular-nums', 'text-title-3', 'font-semibold')
    expect(rank.compareDocumentPosition(slotIn(ranked.container, 'app-icon'))).toBe(Node.DOCUMENT_POSITION_PRECEDING)
    ranked.unmount()

    const plain = render(<Lockup listing={DELTA} size={56} labelWords={LABEL_WORDS} />)
    expect(plain.container.querySelector('[data-slot="lockup-rank"]')).toBeNull()
  })

  it('draws a hairline under a row of a list from its words on, and none where the caller says it ends one', () => {
    const list = render(<Lockup listing={DELTA} size={56} labelWords={LABEL_WORDS} rule />)
    expect(slotIn(list.container, 'lockup')).toHaveClass('before:h-[0.5px]', 'before:bg-border', 'before:start-17')
    list.unmount()

    const alone = render(<Lockup listing={DELTA} size={56} labelWords={LABEL_WORDS} />)
    expect(slotIn(alone.container, 'lockup')).not.toHaveClass('before:bg-border')
  })

  describe('its action', () => {
    it('renders the action beside the link, never inside it', () => {
      const view = render(
        <Lockup
          listing={DELTA}
          size={56}
          labelWords={LABEL_WORDS}
          href='/apps/delta'
          action={<button type='button'>Get</button>}
        />
      )
      const link = screen.getByRole('link')
      const action = slotIn(view.container, 'lockup-action')

      expect(view.container.querySelector('a button')).toBeNull()
      expect(link.contains(action)).toBe(false)
      expect(link.parentElement).toBe(action.parentElement)
      expect(link.parentElement).toBe(slotIn(view.container, 'lockup'))
      expect(within(action).getByRole('button', { name: 'Get' })).toBeInTheDocument()
    })

    it('renders the pill as words inside the link when there is no action', () => {
      const view = render(<Lockup listing={DELTA} size={56} pill='View' labelWords={LABEL_WORDS} href='/apps/delta' />)
      const pill = slotIn(view.container, 'lockup-action')

      expect(pill.tagName).toBe('SPAN')
      expect(pill).toHaveTextContent('View')
      expect(pill).toHaveClass('rounded-full', 'font-bold', 'text-body', 'bg-primary/12', 'text-primary')
      expect(screen.getByRole('link').contains(pill)).toBe(true)
      expect(view.container.querySelector('button')).toBeNull()
    })

    it('lets a press through a pill that is only words, in a card that is the link', () => {
      const card = render(<Lockup listing={DELTA} size={48} pill='View' labelWords={LABEL_WORDS} />)
      expect(slotIn(card.container, 'lockup-action')).toHaveClass('pointer-events-none')
      card.unmount()

      const row = render(<Lockup listing={DELTA} size={56} pill='View' labelWords={LABEL_WORDS} href='/apps/delta' />)
      expect(slotIn(row.container, 'lockup-action')).not.toHaveClass('pointer-events-none')
    })

    it('shows neither when it was given neither, and the action when it was given both', () => {
      const none = render(<Lockup listing={DELTA} size={56} labelWords={LABEL_WORDS} />)
      expect(none.container.querySelector('[data-slot="lockup-action"]')).toBeNull()
      none.unmount()

      render(
        <Lockup
          listing={DELTA}
          size={56}
          pill='View'
          action={<button type='button'>Get</button>}
          labelWords={LABEL_WORDS}
        />
      )
      expect(screen.getByRole('button', { name: 'Get' })).toBeInTheDocument()
      expect(screen.queryByText('View')).toBeNull()
    })
  })

  describe('its labels', () => {
    it("shows each label as a badge under the subtitle, in LABELS order, in the caller's words", () => {
      const view = render(
        <Lockup listing={labelled(['tweaked', 'beta', 'patreon'])} size={56} labelWords={LABEL_WORDS} />
      )
      const labels = slotIn(view.container, 'lockup-labels')
      const badges = [...labels.querySelectorAll('[data-slot="lockup-label"]')]

      expect(badges.map((badge) => badge.textContent)).toEqual(['Tweaked build', 'Beta', 'Patreon'])
      expect(badges.map((badge) => badge.getAttribute('data-variant'))).toEqual(['warning', 'label', 'label'])
      expect(slotIn(view.container, 'lockup-subtitle').nextElementSibling).toBe(labels)
    })

    it('warns in amber of what a reader may want to refuse, and states the other three', () => {
      const view = render(<Lockup listing={labelled([...LABELS])} size={56} labelWords={LABEL_WORDS} />)
      const badges = [...view.container.querySelectorAll('[data-slot="lockup-label"]')]

      expect(badges.map((badge) => badge.getAttribute('data-variant'))).toEqual([
        'warning',
        'warning',
        'warning',
        'label',
        'label',
        'label'
      ])
    })

    it('renders no row of labels for an app with none', () => {
      const view = render(<Lockup listing={DELTA} size={56} labelWords={LABEL_WORDS} />)

      expect(view.container.querySelector('[data-slot="lockup-labels"]')).toBeNull()
    })

    it('tells a pre-release build from the app it shares a name with', () => {
      render(<Lockup listing={DELTA_BETA} size={56} labelWords={LABEL_WORDS} />)

      expect(screen.getByText('Beta')).toBeInTheDocument()
    })
  })

  describe('its icon', () => {
    it('blurs the icon only for a mature listing', () => {
      const mature = render(<Lockup listing={MATURE} size={56} labelWords={LABEL_WORDS} href='/apps/delta' />)
      expect(slotIn(mature.container, 'app-icon').closest('[data-slot="sensitive"]')).not.toBeNull()
      mature.unmount()

      const tweaked = render(
        <Lockup listing={labelled(['tweaked', 'jailbreak'])} size={56} labelWords={LABEL_WORDS} href='/apps/delta' />
      )
      expect(slotIn(tweaked.container, 'app-icon').closest('[data-slot="sensitive"]')).toBeNull()
    })

    it('keeps the control that lifts the blur out of the link, and the whole row pressable', () => {
      const view = render(
        <Lockup
          listing={MATURE}
          size={56}
          labelWords={LABEL_WORDS}
          href='/apps/delta'
          revealLabel='Show this artwork'
        />
      )

      expect(screen.getByRole('button', { name: 'Show this artwork' })).toBeInTheDocument()
      expect(view.container.querySelector('a button')).toBeNull()
      // The link covers the row, and the control stands over it.
      expect(screen.getByRole('link')).toHaveClass('after:absolute', 'after:inset-0')
      expect(slotIn(view.container, 'lockup')).toHaveClass('[&_[data-slot=sensitive-reveal]]:z-1')
    })

    it('draws the icon at 64, 56 or 48 with the icon squircle', () => {
      for (const [size, step] of [
        [64, 'size-16'],
        [56, 'size-14'],
        [48, 'size-12']
      ] as const) {
        const view = render(<Lockup listing={DELTA} size={size} labelWords={LABEL_WORDS} />)

        expect(slotIn(view.container, 'app-icon')).toHaveClass(step, 'rounded-icon', 'artwork-stroke')
        view.unmount()
      }
    })

    it('names the icon for the view transition only when asked to', () => {
      const named = render(<Lockup listing={DELTA} size={64} labelWords={LABEL_WORDS} morph />)
      const plain = render(<Lockup listing={DELTA} size={64} labelWords={LABEL_WORDS} />)

      expect(slotIn(named.container, 'app-icon').style.viewTransitionName).toBeTruthy()
      expect(slotIn(plain.container, 'app-icon').style.viewTransitionName).toBe('')
    })
  })

  it('on colour, its words are white and its labels translucent white', () => {
    const view = render(
      <Lockup listing={DELTA_BETA} size={48} tone='on-colour' pill='View' labelWords={LABEL_WORDS} href='/apps/delta' />
    )

    expect(slotIn(view.container, 'lockup-name')).toHaveClass('text-white')
    expect(slotIn(view.container, 'lockup-subtitle')).toHaveClass('text-white/80')
    expect(slotIn(view.container, 'lockup-subtitle')).not.toHaveClass('text-muted-foreground')
    expect(slotIn(view.container, 'lockup-label')).toHaveClass('bg-white/12', 'text-white')
    expect(slotIn(view.container, 'lockup-label')).not.toHaveClass('bg-muted')
    // On a publisher's colour a warning is as white as the rest: amber would be a third colour nobody chose.
    const warned = render(
      <Lockup
        listing={labelled(['mature'])}
        size={48}
        tone='on-colour'
        pill='View'
        labelWords={LABEL_WORDS}
        href='/apps/delta'
      />
    )
    expect(slotIn(warned.container, 'lockup-label')).toHaveClass('bg-white/12', 'text-white')
    expect(slotIn(warned.container, 'lockup-label')).not.toHaveClass('text-warning')
    warned.unmount()
    // Clear glass is a control on artwork; the key colour on a publisher's would vanish.
    expect(slotIn(view.container, 'lockup-action')).toHaveClass('material-clear', 'text-white')
  })

  it('has no axe violations, with an action, with labels and with a mature icon', async () => {
    const rows = [
      <Lockup key='pill' listing={DELTA_BETA} size={56} pill='View' labelWords={LABEL_WORDS} href='/apps/a' />,
      <Lockup
        key='action'
        listing={DELTA}
        size={56}
        labelWords={LABEL_WORDS}
        href='/apps/b'
        action={<button type='button'>Get Delta</button>}
      />,
      <Lockup key='mature' listing={MATURE} size={56} pill='View' labelWords={LABEL_WORDS} href='/apps/c' />
    ]
    for (const row of rows) {
      const view = render(row)
      const results = await axe(view.container)

      expect(results.violations.map((violation) => violation.id)).toEqual([])
      view.unmount()
    }
  })
})
