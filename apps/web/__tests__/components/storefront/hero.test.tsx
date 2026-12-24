import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA, STIX } from '@altshelf/constants/test-support/catalog'
import { AppIcon } from '@/components/storefront/app-icon'
import { Hero } from '@/components/storefront/hero'
import { SourceIcon } from '@/components/storefront/source-icon'
import { headerTop } from '@/lib/page-top'
import { CONTENT_CLEARANCE } from '@/modules/shell/clearance'
import { render } from '../../helpers/render'

/**
 * The product header (redesign §4.3, recipe C): the icon blurred into a field of its own colours, a shade that keeps
 * white words legible on any of them, the icon, the name as the page heading, and the actions on glass.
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

  it('sets the subtitle and the meta line at white .8, which the shade keeps at AA', () => {
    const view = render(
      <Hero
        variant='app'
        title='Delta'
        subtitle='Classic games in your pocket.'
        meta='Free'
        icon={<AppIcon app={DELTA.app} size='hero' />}
      />
    )

    expect(view.container.querySelector('[data-slot="hero-subtitle"]')).toHaveClass('text-white/80')
    expect(view.container.querySelector('[data-slot="hero-meta"]')).toHaveClass('text-white/80')
  })

  it('says beside its action what that opens, and nothing where there is no action', () => {
    const icon = <AppIcon app={DELTA.app} size='hero' />
    const view = render(<Hero variant='app' title='Delta' icon={icon} actions={<b>Get</b>} note='Opens in SideStore' />)
    const note = view.container.querySelector('[data-slot="hero-note"]')

    expect(note).toHaveTextContent('Opens in SideStore')
    expect(note).toHaveClass('text-white/80')
    expect(note?.previousElementSibling).toHaveTextContent('Get')
  })

  it('paints the publisher’s colour through the tint pair, and nothing else', () => {
    const view = render(
      <Hero variant='app' title='Delta' tint='oklch(0.4 0.15 260)' icon={<AppIcon app={DELTA.app} size='hero' />} />
    )
    const hero = heroIn(view.container)

    expect(hero.style.getPropertyValue('--tint')).toBe('oklch(0.4 0.15 260)')
    expect(hero.style.getPropertyValue('--tint-foreground')).toBe('oklch(1 0 0)')
    expect(hero).toHaveClass('bg-tint', 'text-white')
    expect(hero.style.backgroundColor).toBe('')
  })

  it('draws an app’s icon tile with a shadow and no ring, as apps.apple.com’s header does', () => {
    const view = render(<Hero variant='app' title='Delta' icon={<AppIcon app={DELTA.app} size='hero' />} />)
    const tile = view.container.querySelector('[data-slot="hero-icon"]')

    expect(tile).toHaveClass('rounded-icon')
    expect(tile).not.toHaveClass('ring-2')
  })

  it('gives a source’s icon the same squircle and the same tile as an app’s', () => {
    const view = render(<Hero variant='source' title='STiX' icon={<SourceIcon source={STIX} size='hero' />} />)

    expect(view.container.querySelector('[data-slot="hero-icon"]')).toHaveClass('rounded-icon')
    expect(view.container.querySelector('[data-slot="source-icon"]')).toHaveClass('rounded-icon')
  })

  it('is 286px tall from desktop and starts at the top of the screen on phone and tablet', () => {
    const view = render(<Hero variant='app' title='Delta' icon={<AppIcon app={DELTA.app} size='hero' />} />)
    const content = view.container.querySelector('[data-slot="hero-content"]')

    expect(content).toHaveClass('min-h-100', 'tablet:min-h-85', 'desktop:min-h-71.5')
    // It takes back the room the chrome leaves for the clock, and for an iPad's bar.
    // What the chrome leaves above a page, taken back to the pixel: the header lies behind the clock and the bar.
    const rooms = CONTENT_CLEARANCE.match(/(phone|tablet):pt-\S+/g) ?? []
    expect(rooms).toHaveLength(2)
    expect(heroIn(view.container)).toHaveClass(...rooms.map((room) => room.replace(':pt-', ':-mt-')))
  })

  it('runs under the floating sidebar on a desktop, and keeps its words clear of it', () => {
    const view = render(<Hero variant='app' title='Delta' icon={<AppIcon app={DELTA.app} size='hero' />} />)

    expect(heroIn(view.container)).toHaveClass('-ms-(--dock)', 'ps-[calc(var(--dock)+var(--spare))]', 'pe-(--spare)')
    expect(view.container.querySelector('[data-slot="hero-content"]')).toHaveClass('px-(--gutter)')
  })

  it('stacks and centres on a phone, and lays the icon beside the words elsewhere', () => {
    const view = render(<Hero variant='app' title='Delta' icon={<AppIcon app={DELTA.app} size='hero' />} />)

    expect(view.container.querySelector('[data-slot="hero-content"]')).toHaveClass(
      'flex-col',
      'items-center',
      'text-center',
      'tablet:flex-row',
      'tablet:text-start',
      'desktop:flex-row',
      'desktop:text-start'
    )
  })

  it('sets the name at the header role, tight, and what is under it at body and callout', () => {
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
    expect(view.container.querySelector('[data-slot="hero-subtitle"]')).toHaveClass('text-body')
    expect(view.container.querySelector('[data-slot="hero-meta"]')).toHaveClass('text-callout')
  })

  it('gives the page its own top colour, which Safari paints behind the clock, and starts from exactly that', () => {
    const view = render(
      <Hero variant='app' title='Delta' tint='oklch(0.4 0.15 260)' icon={<AppIcon app={DELTA.app} size='hero' />} />
    )
    const top = headerTop({ tint: 'oklch(0.4 0.15 260)', hasArt: false, colours: [] })

    expect(view.container.querySelector('style[data-slot="page-top"]')?.textContent).toContain(`--page-top:${top}`)
    // The icon may be any colour, so the header is brought to the one the page has at its edge, where Safari shows it.
    expect(view.container.querySelector('[data-slot="hero-edge"]')).toHaveClass(
      'from-(--page-top)',
      'to-transparent',
      'hero-edge'
    )
  })

  it('knows no colour for a header whose icon is mature, beyond the ground it paints', () => {
    const view = render(
      <Hero variant='app' title='Delta' art={ART} sensitive icon={<AppIcon app={DELTA.app} size='hero' />} />
    )

    expect(view.container.querySelector('style[data-slot="page-top"]')?.textContent).toContain(
      headerTop({ hasArt: false, colours: [] })
    )
  })

  it('sets no colour at all without a tint, so the key colour shows through', () => {
    const view = render(<Hero variant='app' title='Delta' icon={<AppIcon app={DELTA.app} size='hero' />} />)

    expect(heroIn(view.container).getAttribute('style')).toBeNull()
  })

  it('is recipe C: the icon blurred 50 over the whole header, under a shade from 40 to 72 % black', () => {
    const view = render(<Hero variant='app' title='Delta' art={ART} icon={<AppIcon app={DELTA.app} size='hero' />} />)
    const field = view.container.querySelector('[data-slot="hero-field"]')
    const art = view.container.querySelector('[data-slot="hero-art"]')

    expect(field).toHaveAttribute('aria-hidden', 'true')
    // Scrolled away, it costs no paint.
    expect(field).toHaveClass('[content-visibility:auto]')
    // The whole icon, stretched: cropped to a band, a header takes the colour of the glyph and not of the icon.
    expect(art).toHaveClass('blur-[50px]', 'scale-120', 'object-fill')
    expect(art).not.toHaveClass('object-cover')
    expect(view.container.querySelectorAll('img[data-slot="hero-art"]')).toHaveLength(1)
    // Amended 2026-12-23: 40 % at the top, where the round buttons sit, and 72 % at the foot.
    expect(view.container.querySelector('[data-slot="hero-shade"]')).toHaveClass(
      'bg-linear-to-b',
      'from-black/40',
      'to-black/72'
    )
    expect(view.container.querySelector('[data-slot="hero-veil"]')).toHaveClass('bg-black/25')
  })

  it('gives the colour back after the shade has taken it, which leaves a white icon as it was', () => {
    // The filter is on the box around the shade and the veil: before them, black would dull whatever it had raised.
    const tinted = render(<Hero variant='app' title='Delta' tint='oklch(0.5 0.2 296)' art={ART} icon={<span />} />)
    expect(tinted.container.querySelector('[data-slot="hero-field"]')).toHaveClass('saturate-325')
    expect(tinted.container.querySelector('[data-slot="hero-tint"]')).toHaveClass('bg-tint/50')
    tinted.unmount()

    // With no colour of the publisher's to steady it, the icon alone is raised less.
    const plain = render(<Hero variant='app' title='Delta' art={ART} icon={<span />} />)
    expect(plain.container.querySelector('[data-slot="hero-field"]')).toHaveClass('saturate-200')
    expect(plain.container.querySelector('[data-slot="hero-tint"]')).toBeNull()
  })

  it('paints nothing blurred around its words, and lifts the icon with a hairline and a depth of its own', () => {
    // A copy of the icon behind it reached over the name, and an iPhone cut it to a square (the plan's amendment 40).
    const view = render(<Hero variant='app' title='Delta' art={ART} icon={<AppIcon app={DELTA.app} size='hero' />} />)
    const content = view.container.querySelector('[data-slot="hero-content"]') as HTMLElement

    for (const element of content.querySelectorAll('*')) {
      expect(element.getAttribute('class') ?? '').not.toMatch(/(^|[\s:])blur-/)
    }
    expect(view.container.querySelector('[data-slot="hero-icon"]')).toHaveClass(
      'shadow-[0_0_0_1.5px_oklch(1_0_0/0.14),0_16px_50px_oklch(0_0_0/0.35)]'
    )
  })

  it('lies on these layers and no other, which are the ones the contrast test counts', () => {
    const view = render(
      <Hero
        variant='source'
        title='STiX'
        tint='oklch(0.4 0.1 200)'
        art={ART}
        colours={['oklch(0.4 0.15 260)']}
        icon={<span />}
      />
    )
    const content = view.container.querySelector('[data-slot="hero-content"]') as HTMLElement
    const under = [...heroIn(view.container).children].filter((layer) => layer !== content)
    const [, field] = under
    const layers = [...(field?.children ?? [])]

    // The first paints nothing. The last is over the round buttons' ground alone, and `page-top.test.ts` has its contrast.
    expect(under.map((layer) => layer.getAttribute('data-slot'))).toEqual(['page-top', 'hero-field', 'hero-edge'])
    expect(layers.map((layer) => layer.getAttribute('data-slot'))).toEqual([
      'hero-art',
      'hero-tint',
      'hero-corners',
      'hero-veil',
      'hero-shade'
    ])
    expect((under.at(-1)?.compareDocumentPosition(content) ?? 0) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('paints a thumbnail, and leaves the ground when it fails', () => {
    const view = render(<Hero variant='app' title='Delta' art={ART} icon={<span />} />)
    const pictures = [...view.container.querySelectorAll('img')]

    expect(pictures).toHaveLength(1)
    expect(new Set(pictures.map((picture) => picture.getAttribute('src'))).size).toBe(1)
    for (const picture of pictures) {
      expect(picture).toHaveAttribute('sizes', '128px')
      expect(picture).toHaveAttribute('alt', '')
      expect(picture).toHaveClass('data-broken:invisible')
    }
  })

  it('wraps no z-index around its content, so the clear-glass Get and Share frost the field', () => {
    const view = render(<Hero variant='app' title='Delta' art={ART} icon={<AppIcon app={DELTA.app} size='hero' />} />)
    const content = view.container.querySelector('[data-slot="hero-content"]') as HTMLElement
    const hero = heroIn(view.container)
    const around: Element[] = []
    for (let element: Element | null = content; element !== null; element = element.parentElement) {
      around.push(element)
      if (element === hero) {
        break
      }
    }

    expect(around.at(-1)).toBe(hero)
    for (const element of around) {
      expect(element.className).not.toMatch(/(^|[\s:])-?z-/)
      // Each of these would be a backdrop root too, and the glass would frost nothing.
      expect(element.className).not.toMatch(/(^|[\s:])(opacity|blur|saturate|mask|mix-blend|backdrop)-/)
    }
    // Painted after the field because it comes after it in the document, and both are positioned.
    const field = view.container.querySelector('[data-slot="hero-field"]') as HTMLElement
    expect(field.compareDocumentPosition(content) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(content).toHaveClass('relative')
  })

  it("lays recipe D from a source's apps over the field at 60 %", () => {
    const view = render(
      <Hero variant='source' title='STiX' art={ART} colours={['oklch(0.4 0.15 260)']} icon={<span />} />
    )
    const corners = view.container.querySelector('[data-slot="hero-corners"]')

    expect(corners?.getAttribute('style')).toContain('radial-gradient(circle at 3% -50%')
    expect(corners).toHaveClass('opacity-60')
    // Darkened until white reads on each, as on a category's tile.
    const pale = render(<Hero variant='source' title='STiX' colours={['oklch(0.9 0.17 95)']} icon={<span />} />)
    expect(pale.container.querySelector('[data-slot="hero-corners"]')?.getAttribute('style')).not.toContain(
      'oklch(0.9 '
    )
    expect(
      render(<Hero variant='app' title='Delta' icon={<span />} />).container.querySelector('[data-slot="hero-corners"]')
    ).toBeNull()
  })

  it('renders no artwork layer when there is none, so the tint alone is the hero', () => {
    const view = render(<Hero variant='app' title='Delta' icon={<AppIcon app={DELTA.app} size='hero' />} />)

    expect(view.container.querySelector('[data-slot="hero-art"]')).toBeNull()
  })

  it('paints nothing from mature artwork, and the ground is the publisher’s colour', () => {
    // The icon in front keeps its own blur and its own control. A field of the same picture would need a second one.
    const view = render(
      <Hero variant='app' title='Delta' art={ART} sensitive icon={<AppIcon app={DELTA.app} size='hero' />} />
    )

    expect(view.container.querySelector('[data-slot="hero-art"]')).toBeNull()
    expect(heroIn(view.container)).toHaveClass('bg-tint')
  })

  it('gives a phone’s words the room its icon leaves, so the icon stands under the buttons and not lower', () => {
    const view = render(<Hero variant='app' title='Delta' icon={<AppIcon app={DELTA.app} size='hero' />} />)

    expect(view.container.querySelector('[data-slot="hero-words"]')).toHaveClass('grid', 'flex-1')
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

  it('puts Share in the corner of a phone and at the far end of the row elsewhere', () => {
    const view = render(
      <Hero
        variant='app'
        title='Delta'
        actions={<button type='button'>Get</button>}
        share={<button type='button'>Share</button>}
        icon={<span />}
      />
    )
    const share = view.container.querySelector('[data-slot="hero-share"]')

    expect(screen.getAllByRole('button', { name: 'Share' })).toHaveLength(1)
    expect(share).toHaveClass('phone:absolute', 'phone:product-corner', 'phone:end-4', 'ms-auto')
    // The corner is the header's, so nothing between the two may be positioned.
    for (const slot of ['hero-words', 'hero-actions']) {
      expect(view.container.querySelector(`[data-slot="${slot}"]`)).not.toHaveClass('relative')
    }
  })

  it('has a way back in the other corner, on a phone alone', () => {
    const view = render(<Hero variant='app' title='Delta' back={{ href: '/apps', label: 'Back' }} icon={<span />} />, {
      device: 'phone'
    })
    const back = within(heroIn(view.container)).getByRole('link', { name: 'Back' })

    expect(back).toHaveAttribute('href', '/apps')
    expect(back).toHaveClass('hidden', 'phone:inline-flex', 'material-clear', 'size-11', 'product-corner', 'absolute')
  })

  it('names the icon for the cross-page morph when the caller says so', () => {
    const view = render(<Hero variant='app' title='Delta' icon={<AppIcon app={DELTA.app} size='hero' morph />} />)
    const icon = view.container.querySelector('[data-slot="app-icon"]') as HTMLElement

    expect(icon.style.viewTransitionName).toBe('icon-com-rileytestut-Delta')
  })

  it("loads its art eagerly, since it is the page's largest paint above the fold", () => {
    const view = render(<Hero variant='app' title='Delta' art={ART} icon={<span />} />)

    for (const picture of view.container.querySelectorAll('img')) {
      expect(picture).not.toHaveAttribute('loading', 'lazy')
    }
  })

  it('lets a name and its line run in the direction of their own script', () => {
    render(<Hero variant='app' title='یاری' subtitle='یاریەکی خۆش' icon={<span />} />)

    expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('dir', 'auto')
    expect(screen.getByText('یاریەکی خۆش')).toHaveAttribute('dir', 'auto')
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
