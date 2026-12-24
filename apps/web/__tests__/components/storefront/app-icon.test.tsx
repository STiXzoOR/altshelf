import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { CLIP, DELTA, DOLPHIN } from '@altshelf/constants/test-support/catalog'
import { AppIcon } from '@/components/storefront/app-icon'
import { render } from '../../helpers/render'

/**
 * The app icon and its two fallbacks. §7.5 requires that every image declares the width it will be painted at, and
 * that an image the health check has already failed costs no request at all — not a failed one, none.
 */

function iconIn(container: HTMLElement): HTMLElement {
  const icon = container.querySelector('[data-slot="app-icon"]')
  if (icon === null) {
    throw new Error('no app icon rendered')
  }
  return icon as HTMLElement
}

describe('app-icon', () => {
  it('offers the browser a set of widths for artwork it may transform', () => {
    // Delta's host is in the registry allowlist, so the optimiser may resize it and `sizes` decides which width
    // a phone actually downloads. §7.5 is this assertion.
    const view = render(<AppIcon app={DELTA.app} />)
    const image = view.container.querySelector('img')

    expect(image?.getAttribute('sizes')).toBeTruthy()
    expect(image?.getAttribute('srcset')).toContain('/_next/image')
  })

  it('passes artwork from a host the registry does not know through untouched', () => {
    // `next/image` throws on a host it was not configured for. A source page that throws because a publisher
    // moved their CDN is worse than one with an unoptimised icon, so the host decides and the page survives.
    const view = render(<AppIcon app={CLIP.app} />)
    const image = view.container.querySelector('img')

    // Untouched, and deferred: the address is carried as written, with no srcset the optimiser would have made,
    // and set as the source only once the tile is near the viewport.
    expect(image?.getAttribute('data-src')).toBe(CLIP.app.iconUrl)
    expect(image?.getAttribute('srcset')).toBeNull()
  })

  it('makes no request at all for artwork the health check has already failed', () => {
    const view = render(<AppIcon app={DOLPHIN.app} />)

    expect(view.container.querySelector('img')).toBeNull()
  })

  it('shows the initial in place of artwork there is none of', () => {
    const withoutArtwork = { ...CLIP.app }
    delete withoutArtwork.iconUrl
    const view = render(<AppIcon app={withoutArtwork} />)

    expect(view.container.querySelector('img')).toBeNull()
    expect(view.container.querySelector('[data-slot="app-icon-fallback"]')?.textContent).toBe('C')
  })

  it('defers the artwork until it is scrolled to, and hides the tile from a reader', () => {
    // A source page lists every app it carries. Without this, opening one costs a request per row at mount.
    const view = render(<AppIcon app={DELTA.app} />)

    expect(view.container.querySelector('img')?.getAttribute('loading')).toBe('lazy')
    expect(view.container.querySelector('[data-slot="app-icon-fallback"]')).toHaveAttribute('aria-hidden', 'true')
  })

  it('paints the stored placeholder while the artwork loads', () => {
    // `next/image` inlines it as a blurred SVG background on the image itself, from `apps.icon_blur`.
    const view = render(<AppIcon app={DELTA.app} />)

    expect(view.container.querySelector('img')?.getAttribute('style')).toContain(DELTA.app.iconBlur)
  })

  it('names the icon for the view transition only when asked to', () => {
    const named = render(<AppIcon app={DELTA.app} morph />)
    const plain = render(<AppIcon app={DELTA.app} />)

    expect(iconIn(named.container).style.viewTransitionName).toBeTruthy()
    expect(iconIn(plain.container).style.viewTransitionName).toBe('')
  })

  it('comes with the page it is on, rather than fading in where it will stand', () => {
    const view = render(<AppIcon app={DELTA.app} morph />)

    expect(iconIn(view.container).style.getPropertyValue('view-transition-class')).toBe('app-icon')
  })

  it('has no name of its own where it is blurred, because the browser would draw it without the blur', () => {
    const view = render(<AppIcon app={{ ...DELTA.app, sensitive: true }} morph />)

    expect(iconIn(view.container).style.viewTransitionName).toBe('')
  })

  it('never puts the bundle identifier where a reader could see it', () => {
    // Constraint 11. The identifier names the transition, which is a style property, and nothing else.
    const view = render(<AppIcon app={DELTA.app} morph />)

    expect(view.container.textContent).not.toContain(DELTA.app.bundleId)
  })

  it('hides itself once it has failed to load, so the tile and the initial under it show in every browser', () => {
    // Chrome paints a broken-image glyph over a decorative image that fails and WebKit a question mark, and neither
    // shows a pseudo-element reliably; `deferred-images` marks a failed image `data-broken`, and this hides it.
    const view = render(<AppIcon app={DELTA.app} />)
    const image = view.container.querySelector('[data-slot="app-icon-image"]')

    expect(image).toHaveClass('data-broken:invisible')
    expect(image).not.toHaveAttribute('data-initial')
    expect(image).not.toHaveClass('before:bg-muted', 'after:content-[attr(data-initial)]')
  })

  it('has no axe violations', async () => {
    const view = render(<AppIcon app={DELTA.app} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })

  /**
   * §19.3 and ADR 0040: the corner of every app icon is the iOS mask ratio, `rounded-icon`, at every size. A
   * radius from the length scale is the right corner at one size and the wrong one at every other.
   */
  it("carries the App Store's 0.5px inset stroke, so a white icon has an edge on a white card", () => {
    const view = render(<AppIcon app={DELTA.app} />)

    expect(iconIn(view.container)).toHaveClass('artwork-stroke')
    expect(iconIn(view.container)).not.toHaveClass('ring-1')
  })

  it('wears the iOS mask at every size', () => {
    for (const size of ['row', 'list', 'card', 'hero', 'tile', 'chart'] as const) {
      const view = render(<AppIcon app={DELTA.app} size={size} />)

      expect(iconIn(view.container), size).toHaveClass('rounded-icon')
      expect(iconIn(view.container).className, size).not.toMatch(/rounded-(xl|2xl|3xl)\b/)
      view.unmount()
    }
  })

  it('sits on the tint at hero size, so a missing icon is a monogram on the colour and not a grey tile', () => {
    const hero = render(<AppIcon app={{ ...DELTA.app, iconUrl: '' }} size='hero' />)

    expect(iconIn(hero.container)).toHaveClass('bg-tint-foreground/20')
    expect(iconIn(hero.container)).not.toHaveClass('bg-muted')
    expect(hero.container.querySelector('[data-slot="app-icon-fallback"]')).toHaveClass(
      'group-data-[size=hero]/icon:text-tint-foreground'
    )
  })

  it('renders the hero and tile sizes §19.3 measures', () => {
    const hero = render(<AppIcon app={DELTA.app} size='hero' />)
    // 128 on a phone, 160 on a tablet, 194 on a desktop.
    expect(iconIn(hero.container)).toHaveClass('size-32', 'tablet:size-40', 'desktop:size-48.5')
    expect(iconIn(hero.container)).not.toHaveClass('lg:size-48')
    hero.unmount()

    const list = render(<AppIcon app={DELTA.app} size='list' />)
    expect(iconIn(list.container)).toHaveClass('size-14')
    expect(list.container.querySelector('img')).toHaveAttribute('sizes', '56px')
    list.unmount()

    const tile = render(<AppIcon app={DELTA.app} size='tile' />)
    expect(iconIn(tile.container)).toHaveClass('size-16')
  })
})

describe('artwork the optimiser cannot reach', () => {
  // jsdom has no IntersectionObserver; one that never fires keeps the tile off screen for the test.
  beforeEach(() => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('defers it until the tile is in view, and keeps a fallback for a reader without scripts', () => {
    // Review against the preview, 2026-09-04: fifty rows of raw feed icons — a megabyte each from some hosts —
    // blew the image budget, because a lazy image still loads well below the fold.
    const view = render(<AppIcon app={{ ...DELTA.app, iconUrl: 'https://icons.example.invalid/delta.png' }} />)
    const image = view.container.querySelector('[data-slot="app-icon-image"]')

    expect(image).not.toBeNull()
    expect(image).not.toHaveAttribute('src')
    expect(image).toHaveAttribute('data-src', 'https://icons.example.invalid/delta.png')
    // React renders `noscript` children only on the server, so the client test can see the element and no more.
    expect(view.container.querySelector('noscript')).not.toBeNull()
  })

  it('loads artwork from an allowed host as before', () => {
    const view = render(<AppIcon app={DELTA.app} />)

    expect(view.container.querySelector('[data-slot="app-icon-image"]')).toHaveAttribute('src')
  })
})
