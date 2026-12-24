import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import type { Listing } from '@altshelf/constants/catalog'
import { CLIP, DELTA, LABEL_WORDS, PROVENANCE } from '@altshelf/constants/test-support/catalog'
import { EditorialCard } from '@/components/storefront/editorial-card'
import { tintStyle } from '@/lib/tint'
import { render } from '../../helpers/render'

/**
 * The one card with a picture and a headline (redesign §6): an app's screenshots, or a picture the caller gives it, on
 * a wash of its own colour, the words at the foot under a shade, and the app itself as a lockup.
 */
const MATURE: Listing = { ...DELTA, app: { ...DELTA.app, labels: ['mature'], sensitive: true } }

const props = { listing: DELTA, eyebrow: 'Games', href: '/apps/delta', labelWords: LABEL_WORDS } as const

function slotIn(container: HTMLElement, slot: string): HTMLElement {
  const part = container.querySelector(`[data-slot="${slot}"]`)
  if (part === null) {
    throw new Error(`no ${slot} rendered`)
  }
  return part as HTMLElement
}

const slotsIn = (container: HTMLElement, slot: string): HTMLElement[] => [
  ...container.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)
]

describe.each(['expanded', 'today'] as const)('%s', (variant) => {
  it('is a Luma card: 32px corners from tablet, 28 on a phone, and the card ring', () => {
    const view = render(<EditorialCard {...props} variant={variant} />)
    const card = slotIn(view.container, 'editorial-card')

    expect(card).toHaveClass('rounded-4xl', 'phone:rounded-3xl', 'overflow-hidden')
    expect(card).toHaveClass('ring-1', 'ring-foreground/5', 'dark:ring-foreground/9')
    expect(card).toHaveAttribute('data-variant', variant)
  })

  it('lets a publisher’s words run in the direction of their own script', () => {
    const view = render(<EditorialCard {...props} variant={variant} />)

    expect(slotIn(view.container, 'editorial-card-title')).toHaveAttribute('dir', 'auto')
    for (const blurb of slotsIn(view.container, 'editorial-card-blurb')) {
      expect(blurb).toHaveAttribute('dir', 'auto')
    }
  })

  it('is one stretched link, with the action laid over it as a sibling', () => {
    const view = render(<EditorialCard {...props} variant={variant} action={<button type='button'>Get</button>} />)
    const link = screen.getByRole('link')

    expect(link).toHaveAttribute('href', '/apps/delta')
    expect(link).toHaveClass('after:absolute', 'after:inset-0')
    expect(link.contains(screen.getByRole('button', { name: 'Get' }))).toBe(false)
    expect(slotIn(view.container, 'lockup-action')).toHaveClass('relative', 'z-1')
    // The lockup leaves the link its corner of the card: a positioned row would lie over it.
    expect(slotIn(view.container, 'lockup')).toHaveClass('static')
  })

  it("protects its words with a shade at the foot, and frosts nothing but the pill's own ground", () => {
    const view = render(<EditorialCard {...props} variant={variant} />)

    expect(slotIn(view.container, 'editorial-card-words').className).toContain('oklch(0_0_0/0.62)')
    for (const part of view.container.querySelectorAll('[data-slot]')) {
      expect(part.className).not.toMatch(/backdrop-|material-glass/)
    }
  })

  it("leads with the app's own line, names the app in the lockup, and says neither twice", () => {
    const view = render(<EditorialCard {...props} variant={variant} level={2} />)
    const heading = screen.getByRole('heading', { level: 2 })

    expect(heading).toHaveTextContent('Classic games, one app')
    // 28 on 32 on a desktop too, which `text-header` alone would set at 34 on 40.
    expect(heading).toHaveClass('text-header', 'desktop:text-large-title', 'desktop:leading-8', 'font-bold')
    expect(slotIn(view.container, 'lockup-name')).toHaveTextContent('Delta')
    expect(slotIn(view.container, 'lockup-subtitle')).toHaveTextContent('Riley Testut')
    expect(screen.getAllByText('Classic games, one app')).toHaveLength(1)
    // A list of links read aloud says which app each one opens.
    expect(screen.getByRole('link', { name: 'Classic games, one app, Delta' })).toBeInTheDocument()
  })

  it('leads with the name when the publisher wrote no line of their own', () => {
    const { subtitle: _, ...app } = DELTA.app
    render(<EditorialCard {...props} variant={variant} listing={{ ...DELTA, app }} />)

    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Delta')
    expect(screen.getByRole('link', { name: 'Delta' })).toBeInTheDocument()
  })

  it("takes a story's own words over the app's", () => {
    const view = render(
      <EditorialCard {...props} variant={variant} title='Delta 1.7 is here' blurb='Two screens, one app.' />
    )

    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Delta 1.7 is here')
    expect(slotIn(view.container, 'editorial-card-blurb')).toHaveTextContent('Two screens, one app.')
    expect(slotIn(view.container, 'lockup-subtitle')).toHaveTextContent('Classic games, one app')
  })

  it('sets the eyebrow over the title, as ordinary text', () => {
    const view = render(<EditorialCard {...props} variant={variant} />)
    const eyebrow = slotIn(view.container, 'editorial-card-eyebrow')

    expect(eyebrow).toHaveTextContent('Games')
    expect(eyebrow).toHaveClass('text-callout', 'font-semibold', 'uppercase', 'text-white/85')
    // It may name a source, whose name can be one long word: it is cut, and never widens the card's column.
    expect(eyebrow).toHaveClass('truncate')
    expect(eyebrow.parentElement).toHaveClass('grid-cols-1')
    expect(screen.queryByRole('heading', { name: 'Games' })).toBeNull()
  })

  it("stands the publisher's upright screenshots side by side, whole, at the width each is painted", () => {
    const view = render(<EditorialCard {...props} variant={variant} />)
    const shots = slotsIn(view.container, 'editorial-card-shot')

    // The phone's two; the tablet's stays out while there are any.
    expect(shots).toHaveLength(2)
    expect(shots[0]?.style.aspectRatio).toBe('1170 / 2532')
    expect(shots[0]).toHaveClass('w-[29%]', 'max-w-34', 'rounded-xl')
    expect(shots[1]).toHaveClass('mt-5')
    const art = shots[0]?.querySelector('img')
    expect(art?.getAttribute('src')).toContain(encodeURIComponent(DELTA.app.screenshots?.[0]?.url ?? ''))
    expect(art).toHaveAttribute('sizes', '(min-width: 740px) 136px, 29vw')
    expect(art).toHaveAttribute('alt', '')
  })

  it('shows one wide screenshot across when none stands upright', () => {
    const wide = [
      { url: 'https://raw.githubusercontent.com/example/altsource/main/a.png', width: 2532, height: 1170 },
      { url: 'https://raw.githubusercontent.com/example/altsource/main/b.png', width: 2532, height: 1170 }
    ]
    const view = render(
      <EditorialCard {...props} variant={variant} listing={{ ...DELTA, app: { ...DELTA.app, screenshots: wide } }} />
    )
    const shots = slotsIn(view.container, 'editorial-card-shot')

    expect(shots).toHaveLength(1)
    expect(shots[0]).toHaveClass('w-full', 'max-w-140')
  })

  it('shows a picture of the caller’s across its head in place of the screenshots', () => {
    const image = 'https://raw.githubusercontent.com/example/altsource/main/news-delta.png'
    const view = render(<EditorialCard {...props} variant={variant} image={image} />)

    expect(slotsIn(view.container, 'editorial-card-shot')).toHaveLength(0)
    const picture = slotIn(view.container, 'editorial-card-image')
    expect(picture).toHaveClass('aspect-3/2')
    expect(picture.querySelector('img')?.getAttribute('src')).toContain(encodeURIComponent(image))
    expect(slotIn(view.container, 'editorial-card-fill').getAttribute('src')).toContain(encodeURIComponent(image))
  })

  it('costs no paint for a wash that is off screen, and clips neither its shadow nor its focus ring for it', () => {
    const view = render(<EditorialCard {...props} variant={variant} />)

    expect(slotIn(view.container, 'editorial-card-fill').parentElement).toHaveClass(
      '[content-visibility:auto]',
      'absolute',
      'inset-0',
      '-z-1'
    )
    expect(slotIn(view.container, 'editorial-card')).not.toHaveClass('[content-visibility:auto]')
  })

  it("washes itself in the app's icon, whole and stretched, and not in a screenshot, which has every colour in it", () => {
    const view = render(<EditorialCard {...props} variant={variant} />)
    const fill = slotIn(view.container, 'editorial-card-fill')

    expect(fill.getAttribute('src')).toContain(encodeURIComponent(DELTA.app.iconUrl ?? ''))
    expect(fill).toHaveClass('object-fill')
  })

  it('lights its publisher’s colour with the icon, on a ground of its own, and lays the icon over the key colour without one', () => {
    const lit = render(<EditorialCard {...props} variant={variant} />)
    expect(slotIn(lit.container, 'editorial-card-fill')).toHaveClass('hero-glow')
    // What skips its paint is a group of its own, and a blend reaches no further than its group.
    expect(slotIn(lit.container, 'editorial-card-fill').parentElement).toHaveClass('bg-tint')
    lit.unmount()

    const { tint, ...plain } = DELTA.app
    expect(tint).toBeDefined()
    const laid = render(<EditorialCard {...props} variant={variant} listing={{ ...DELTA, app: plain }} />)
    expect(slotIn(laid.container, 'editorial-card-fill')).toHaveClass('hero-fill')
  })

  it('stands the icon large where the pictures would be when there are none', () => {
    const view = render(<EditorialCard {...props} variant={variant} listing={PROVENANCE} />)
    const icon = slotIn(view.container, 'editorial-card-icon').querySelector('[data-slot="app-icon"]')

    expect(slotsIn(view.container, 'editorial-card-shot')).toHaveLength(0)
    expect(icon).toHaveAttribute('data-size', 'hero')
    expect(icon).toHaveClass('size-36', 'tablet:size-44', 'desktop:size-44')
    expect(slotIn(view.container, 'editorial-card-fill').getAttribute('src')).toContain(
      encodeURIComponent(PROVENANCE.app.iconUrl ?? '')
    )
  })

  it("keeps the publisher's colour under everything, the caller's before the app's, and the key colour when there is none", () => {
    const own = render(<EditorialCard {...props} variant={variant} />)
    expect(slotIn(own.container, 'editorial-card').style.getPropertyValue('--tint')).not.toBe('')
    expect(slotIn(own.container, 'editorial-card')).toHaveClass('bg-tint')
    own.unmount()

    const given = tintStyle('oklch(0.4 0.1 20)')
    const story = render(<EditorialCard {...props} variant={variant} tint={given ?? {}} />)
    expect(slotIn(story.container, 'editorial-card').style.getPropertyValue('--tint')).toBe('oklch(0.4 0.1 20)')
    story.unmount()

    const none = render(<EditorialCard {...props} variant={variant} listing={CLIP} />)
    expect(slotIn(none.container, 'editorial-card').style.getPropertyValue('--tint')).toBe('')
  })

  it('blurs its art only for mature listings', () => {
    const plain = render(<EditorialCard {...props} variant={variant} />)
    expect(plain.container.querySelector('[data-slot="sensitive"]')).toBeNull()
    plain.unmount()

    const mature = render(<EditorialCard {...props} variant={variant} listing={MATURE} revealLabel='Show it' />)
    for (const image of mature.container.querySelectorAll('img')) {
      expect(image.closest('[data-slot="sensitive"]')).not.toBeNull()
    }
    // The wash is the same picture, and no blur a reader lifts covers it.
    expect(mature.container.querySelector('[data-slot="editorial-card-fill"]')).toBeNull()
    expect(screen.getAllByRole('button', { name: 'Show it' }).length).toBeGreaterThan(0)
    expect(mature.container.querySelector('a button')).toBeNull()
    // The link keeps to the words, so what lifts the blur over the pictures can be pressed.
    expect(slotIn(mature.container, 'editorial-card-words')).toHaveClass('relative')
  })

  it('has its icon behind its pictures, which stands there once none of them loads', () => {
    const view = render(<EditorialCard {...props} variant={variant} />)
    const shots = slotIn(view.container, 'editorial-card-shots')
    const icon = slotIn(view.container, 'editorial-card-icon')

    expect(shots).toHaveClass('peer', 'not-has-[img:not([data-broken])]:hidden')
    expect(shots.nextElementSibling).toBe(icon)
    expect(icon).toHaveClass('hidden', 'peer-not-has-[img:not([data-broken])]:flex')
    expect(icon).toHaveAttribute('aria-hidden', 'true')
  })

  it('has it behind a story’s own picture too, and under a mature app’s one blur', () => {
    const story = render(<EditorialCard {...props} variant={variant} image='https://cdn.example.invalid/story.png' />)
    expect(slotIn(story.container, 'editorial-card-image')).toHaveClass('peer')
    expect(slotIn(story.container, 'editorial-card-icon')).toHaveClass('hidden')
    story.unmount()

    const mature = render(<EditorialCard {...props} variant={variant} listing={MATURE} revealLabel='Show it' />)
    expect(slotIn(mature.container, 'editorial-card-icon').closest('[data-slot="sensitive"]')).not.toBeNull()
    expect(slotIn(mature.container, 'editorial-card-icon').querySelector('[data-slot="sensitive"]')).toBeNull()
  })

  it('when its art fails to load, it shows its tint ground and no broken image', () => {
    const view = render(<EditorialCard {...props} variant={variant} />)
    for (const shot of slotsIn(view.container, 'editorial-card-shot')) {
      const art = shot.querySelector('img')
      if (art === null) {
        throw new Error('no picture rendered')
      }
      fireEvent.error(art)
      expect(shot.querySelector('img')).toBeNull()
      // A frame with nothing in it goes too.
      expect(shot).toHaveClass('not-has-[img]:hidden')
    }

    expect(slotIn(view.container, 'editorial-card').style.getPropertyValue('--tint')).not.toBe('')
    expect(screen.getByRole('heading', { level: 3 })).toBeInTheDocument()
    expect(slotIn(view.container, 'lockup')).toBeInTheDocument()
  })

  it('loads its first picture eagerly when it leads the page, and lazily otherwise', () => {
    const first = render(<EditorialCard {...props} variant={variant} priority />)
    const arts = slotsIn(first.container, 'editorial-card-shot').map((shot) => shot.querySelector('img'))
    expect(arts[0]).toHaveAttribute('fetchpriority', 'high')
    expect(arts[0]).not.toHaveAttribute('loading', 'lazy')
    first.unmount()

    const later = render(<EditorialCard {...props} variant={variant} />)
    for (const image of later.container.querySelectorAll('img')) {
      expect(image).toHaveAttribute('loading', 'lazy')
    }
  })

  it('carries what there is to know about the app', () => {
    render(<EditorialCard {...props} variant={variant} listing={CLIP} />)

    expect(screen.getByText('AltStore PAL only')).toHaveAttribute('data-slot', 'lockup-label')
  })

  it('has no axe violations, plain and mature', async () => {
    for (const listing of [DELTA, MATURE]) {
      const view = render(<EditorialCard {...props} variant={variant} listing={listing} />)
      const results = await axe(view.container)

      expect(results.violations.map((violation) => violation.id)).toEqual([])
      view.unmount()
    }
  })
})

describe('the two variants', () => {
  it('stand at the heights of a hero and of a Today card, however long a headline or tall a picture is', () => {
    const hero = render(<EditorialCard {...props} variant='expanded' />)
    expect(slotIn(hero.container, 'editorial-card')).toHaveClass('h-137', 'phone:h-122')
    hero.unmount()

    const today = render(<EditorialCard {...props} variant='today' />)
    expect(slotIn(today.container, 'editorial-card')).toHaveClass('h-100', 'phone:h-120.5')
    today.unmount()

    // With no picture a phone's card is shorter, and stands as tall as its neighbours in a shelf.
    const plain = render(<EditorialCard {...props} variant='today' listing={PROVENANCE} />)
    expect(slotIn(plain.container, 'editorial-card')).toHaveClass(
      'h-100',
      'phone:h-full',
      'phone:min-h-100',
      'phone:max-h-120.5'
    )
  })

  it('lift off the page on the approved depth, which in dark is most of what shows its edge', () => {
    const view = render(<EditorialCard {...props} variant='expanded' />)

    expect(slotIn(view.container, 'editorial-card')).toHaveClass(
      'shadow-[0_4px_14px_oklch(0_0_0/0.07)]',
      'dark:shadow-[0_4px_14px_oklch(0_0_0/0.4)]',
      'ring-foreground/5',
      'dark:ring-foreground/9'
    )
  })

  it('keep their words whole: two lines of headline, and the pictures give up the room', () => {
    const view = render(<EditorialCard {...props} variant='expanded' />)

    expect(slotIn(view.container, 'editorial-card-title')).toHaveClass('line-clamp-2')
    expect(slotIn(view.container, 'editorial-card-words')).toHaveClass('shrink-0')
    // Cut at the words' own padding, so no word ever lies on a screenshot.
    expect(slotIn(view.container, 'editorial-card-shots')).toHaveClass('min-h-0', 'flex-1', 'overflow-hidden')
  })

  it('draws no screenshot taller than a phone, whatever a feed says it measures', () => {
    const app = { ...DELTA.app, screenshots: [{ url: 'https://example.com/tall.png', width: 300, height: 3000 }] }
    const view = render(<EditorialCard {...props} variant='expanded' listing={{ ...DELTA, app }} />)

    expect(slotIn(view.container, 'editorial-card-shot').style.aspectRatio).toBe('1170 / 2532')
  })

  it('stacks a story whose card is narrow, and gives its words 340 beside the picture where there is room', () => {
    const view = render(<EditorialCard {...props} variant='today' stretch image='https://example.invalid/a.jpg' />)
    const card = slotIn(view.container, 'editorial-card')

    // The card's own width decides, because the sidebar takes room from it.
    expect(card.parentElement).toHaveClass('@container')
    expect(card).toHaveClass('flex', '@min-[900px]:grid', 'h-auto')
    expect(card).toHaveClass('@min-[900px]:grid-cols-[minmax(0,1.15fr)_minmax(340px,1fr)]')
    expect(slotIn(view.container, 'editorial-card-image')).toHaveClass('aspect-video', 'phone:aspect-3/2')
    // Its headline is a sentence, and a phone has room for a third line of it.
    expect(slotIn(view.container, 'editorial-card-title')).toHaveClass('phone:line-clamp-3', 'tablet:line-clamp-5')
    // Over the words an empty box is a hole in the card. Beside them it is the card's colour.
    expect(slotIn(view.container, 'editorial-card-image')).toHaveClass(
      '@max-[900px]:not-has-[img]:hidden',
      '@max-[900px]:has-data-broken:hidden'
    )
  })

  it("lays a row's wide card out with its picture beside its words, except on a phone", () => {
    const view = render(<EditorialCard {...props} variant='today' stretch />)

    expect(slotIn(view.container, 'editorial-card')).toHaveClass(
      'grid',
      'grid-cols-[minmax(0,1.15fr)_minmax(340px,1fr)]',
      'phone:flex'
    )
    // The shade is the card's and not the words', so no edge of it stands beside the picture: under every picture, over
    // the wash, and gone on a phone, where the words have their own.
    const shade = slotIn(view.container, 'editorial-card-shade')
    expect(shade.parentElement).toBe(slotIn(view.container, 'editorial-card'))
    expect(shade).toHaveClass('absolute', 'inset-0', '-z-1', 'phone:hidden')
    expect(slotIn(view.container, 'editorial-card-words')).toHaveClass('bg-none')
    // Nothing is cut beside the words, or the pictures' shadow would end in an edge under them.
    expect(slotIn(view.container, 'editorial-card-shots')).toHaveClass('overflow-visible', 'phone:overflow-hidden')
    // An auto margin would keep it from stretching, and its shade would start half way down the card.
    expect(slotIn(view.container, 'editorial-card-words')).toHaveClass('self-stretch', 'mt-0', 'phone:mt-auto')
    expect(slotIn(view.container, 'editorial-card-words')).not.toHaveClass('mt-auto')
  })
})
