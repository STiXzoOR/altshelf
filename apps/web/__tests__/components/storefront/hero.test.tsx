import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA, STIX } from '@altshelf/constants/test-support/catalog'
import { AppIcon } from '@/components/storefront/app-icon'
import { Hero } from '@/components/storefront/hero'
import { SourceIcon } from '@/components/storefront/source-icon'
import { render } from '../../helpers/render'

/**
 * The product hero (§19.6): the publisher's colour as the ground, the artwork blurred over it, the icon tile, the
 * name as the page heading, and the actions. `apps.apple.com` paints the app's colour full-bleed; AltStore's phone
 * header does the same; this is both.
 */

const ART = 'https://raw.githubusercontent.com/example/altsource/main/delta-1.png'

function heroIn(container: HTMLElement): HTMLElement {
  const hero = container.querySelector('[data-slot="hero"]')
  if (hero === null) {
    throw new Error('no hero rendered')
  }
  return hero as HTMLElement
}

describe('hero', () => {
  it('makes the name the page heading', () => {
    render(<Hero variant='app' title='Delta' icon={<AppIcon app={DELTA.app} size='hero' />} />)

    expect(screen.getByRole('heading', { level: 1, name: 'Delta' })).toBeInTheDocument()
  })

  it("sets the subtitle and the attributes line at white .6, as the App Store's product header does", () => {
    const view = render(
      <Hero
        variant='app'
        title='Delta'
        subtitle='Classic games in your pocket.'
        meta='Free'
        icon={<AppIcon app={DELTA.app} size='hero' />}
      />
    )

    expect(view.container.querySelector('[data-slot="hero-subtitle"]')).toHaveClass('text-white/60')
    expect(view.container.querySelector('[data-slot="hero-meta"]')).toHaveClass('text-white/60')
  })

  it('paints the publisher’s colour through the tint pair, and nothing else', () => {
    const view = render(
      <Hero variant='app' title='Delta' tint='oklch(0.4 0.15 260)' icon={<AppIcon app={DELTA.app} size='hero' />} />
    )
    const hero = heroIn(view.container)

    expect(hero.style.getPropertyValue('--tint')).toBe('oklch(0.4 0.15 260)')
    expect(hero.style.getPropertyValue('--tint-foreground')).toBe('oklch(1 0 0)')
    expect(hero).toHaveClass('bg-tint', 'text-tint-foreground')
    expect(hero.style.backgroundColor).toBe('')
  })

  it('draws an app’s icon tile with a shadow and no ring, as apps.apple.com’s header does', () => {
    const view = render(<Hero variant='app' title='Delta' icon={<AppIcon app={DELTA.app} size='hero' />} />)
    const tile = view.container.querySelector('[data-slot="hero-icon"]')

    expect(tile).toHaveClass('shadow-lg', 'rounded-icon')
    expect(tile).not.toHaveClass('ring-2')
  })

  it('keeps the ring on a source’s round mark, which has no edge of its own on the tint', () => {
    const view = render(<Hero variant='source' title='STiX' icon={<span />} />)

    expect(view.container.querySelector('[data-slot="hero-icon"]')).toHaveClass('rounded-full', 'ring-2')
  })

  it('centres its words in the band from lg, as apps.apple.com centres them in its 286px header', () => {
    const view = render(<Hero variant='app' title='Delta' icon={<AppIcon app={DELTA.app} size='hero' />} />)

    expect(heroIn(view.container)).toHaveClass('lg:flex', 'lg:flex-col', 'lg:justify-center', 'lg:min-h-71.5')
    expect(heroIn(view.container)).not.toHaveClass('lg:min-h-72')
  })

  it("lays the lockup out as apps.apple.com's product header: 46px above and below, the icon 26px from the words", () => {
    const view = render(<Hero variant='app' title='Delta' icon={<AppIcon app={DELTA.app} size='hero' />} />)
    const content = view.container.querySelector('[data-slot="hero-content"]')

    expect(content).toHaveClass('lg:px-10', 'lg:py-11.5', 'lg:gap-x-6.5')
    expect(content).not.toHaveClass('lg:py-10', 'lg:gap-x-8', 'max-w-7xl')
  })

  it('sets the name at the header role, tight, and the subtitle at title-2 bold, the meta at body', () => {
    const view = render(
      <Hero
        variant='app'
        title='Delta'
        subtitle='Classic games, one app'
        meta='Free · AltStore · 3 sources'
        icon={<AppIcon app={DELTA.app} size='hero' />}
      />
    )

    expect(view.container.querySelector('[data-slot="hero-title"]')).toHaveClass(
      'text-header',
      'font-bold',
      'tracking-[-0.02em]'
    )
    expect(view.container.querySelector('[data-slot="hero-title"]')).not.toHaveClass('text-xl', 'lg:text-4xl')
    expect(view.container.querySelector('[data-slot="hero-subtitle"]')).toHaveClass('text-title-2', 'font-bold')
    expect(view.container.querySelector('[data-slot="hero-meta"]')).toHaveClass('text-body')
  })

  it('sets no colour at all without a tint, so the key colour shows through', () => {
    const view = render(<Hero variant='app' title='Delta' icon={<AppIcon app={DELTA.app} size='hero' />} />)

    expect(heroIn(view.container).getAttribute('style')).toBeNull()
  })

  it("washes the artwork on the hero material and shades it to the foot, as apps.apple.com's header does", () => {
    const view = render(
      <Hero
        variant='app'
        title='Delta'
        art='https://cdn.altstore.io/delta.png'
        icon={<AppIcon app={DELTA.app} size='hero' />}
      />
    )

    expect(view.container.querySelector('[data-slot="hero-wash"]')).toHaveClass('backdrop-material-hero')
    // A veil of .35 black over the wash: a light icon washed light left the title at 2.7 on AltStore's own page
    // (2026-09-07), and the shade below only covers the foot.
    expect(view.container.querySelector('[data-slot="hero-veil"]')).toHaveClass('bg-black/35', 'absolute', 'inset-0')
    expect(view.container.querySelector('[data-slot="hero-shade"]')).toHaveClass(
      'from-transparent',
      'from-20%',
      'to-black/60'
    )
  })

  it('paints the artwork behind the words, hidden from a reader and sized for the viewport', () => {
    const view = render(<Hero variant='app' title='Delta' art={ART} icon={<AppIcon app={DELTA.app} size='hero' />} />)
    const art = view.container.querySelector('[data-slot="hero-art"]')

    expect(art).toHaveAttribute('aria-hidden', 'true')
    const image = art?.querySelector('img')
    expect(image).toHaveAttribute('alt', '')
    expect(image?.getAttribute('sizes')).toBeTruthy()
    expect(image).toHaveClass('object-cover')
    expect(image).not.toHaveClass('blur-3xl')
  })

  it('renders no artwork layer when there is none, so the tint alone is the hero', () => {
    const view = render(<Hero variant='app' title='Delta' icon={<AppIcon app={DELTA.app} size='hero' />} />)

    expect(view.container.querySelector('[data-slot="hero-art"]')).toBeNull()
  })

  it('keeps a flagged source’s artwork behind the blur a reader lifts', () => {
    const view = render(
      <Hero
        variant='app'
        title='Delta'
        art={ART}
        sensitive
        revealLabel='Show this artwork'
        icon={<AppIcon app={DELTA.app} size='hero' />}
      />
    )

    expect(view.container.querySelector('[data-slot="sensitive"] [data-slot="hero-art"]')).not.toBeNull()
  })

  it('says which build it is when the listing is a beta', () => {
    render(<Hero variant='app' title='Delta' badge='Beta' icon={<AppIcon app={DELTA.app} size='hero' />} />)

    expect(screen.getByText('Beta')).toBeInTheDocument()
  })

  it('puts the subtitle and the meta line under the name, and the actions in their own row', () => {
    const view = render(
      <Hero
        variant='app'
        title='Delta'
        subtitle='Classic games, one app'
        meta='Free · AltStore · 3 sources'
        actions={<button type='button'>Get</button>}
        icon={<AppIcon app={DELTA.app} size='hero' />}
      />
    )

    expect(screen.getByText('Classic games, one app')).toBeInTheDocument()
    expect(screen.getByText('Free · AltStore · 3 sources')).toBeInTheDocument()
    expect(view.container.querySelector('[data-slot="hero-actions"]')?.querySelector('button')).toHaveTextContent('Get')
  })

  it('carries a source’s ribbon inside the hero', () => {
    const view = render(
      <Hero
        variant='source'
        title='STiX Apps'
        icon={<SourceIcon source={STIX} />}
        ribbon={<dl data-testid='facts'>facts</dl>}
      />
    )

    expect(view.container.querySelector('[data-slot="hero"] [data-testid="facts"]')).not.toBeNull()
  })

  it('names the icon for the cross-page morph when the caller says so', () => {
    const view = render(<Hero variant='app' title='Delta' icon={<AppIcon app={DELTA.app} size='hero' morph />} />)
    const icon = view.container.querySelector('[data-slot="app-icon"]') as HTMLElement

    expect(icon.style.viewTransitionName).toBe('icon-com-rileytestut-Delta')
  })

  it("loads its art eagerly, since it is the page's largest paint above the fold", () => {
    const view = render(
      <Hero
        variant='app'
        title='Delta'
        art='https://raw.githubusercontent.com/example/altsource/main/delta-1.png'
        icon={<span />}
      />
    )
    const art = view.container.querySelector('[data-slot="hero-art-image"]')

    expect(art).not.toBeNull()
    expect(art).not.toHaveAttribute('loading', 'lazy')
  })

  it('has no axe violations in either scheme', async () => {
    for (const scheme of ['light', 'dark'] as const) {
      const view = render(
        <div className={scheme}>
          <Hero
            variant='app'
            title='Delta'
            subtitle='Classic games, one app'
            tint='oklch(0.4 0.15 260)'
            art={ART}
            badge='Beta'
            actions={<button type='button'>Get</button>}
            icon={<AppIcon app={DELTA.app} size='hero' />}
          />
        </div>
      )
      const results = await axe(view.container)

      expect(results.violations.map((violation) => violation.id)).toEqual([])
      view.unmount()
    }
  })
})

describe('the source hero’s ribbon', () => {
  it('sits on its own row at every width, never beside the words', () => {
    // Review pass, 2026-09-04: at 1440 the ribbon sat beside the words and squeezed the subtitle and the actions.
    const view = render(
      <Hero
        variant='source'
        title='STiX Apps'
        icon={<SourceIcon source={STIX} />}
        ribbon={<dl data-testid='facts'>facts</dl>}
      />
    )
    const slot = view.container.querySelector('[data-slot="hero-ribbon"]') as HTMLElement

    expect(slot).toHaveClass('basis-full')
    expect(slot.className).not.toMatch(/max-w/)
  })
})
