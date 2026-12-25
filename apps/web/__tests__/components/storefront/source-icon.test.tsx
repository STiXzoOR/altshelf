import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { FRINGE, STIX } from '@altshelf/constants/test-support/catalog'
import { SourceIcon } from '@/components/storefront/source-icon'
import { render } from '../../helpers/render'

/** A source's mark: round, with the same two fallbacks as an app's icon. */
describe('source-icon', () => {
  it('sits on the tint at hero size, with the monogram large, rather than on a grey disc', () => {
    // On a source's hero a 192px muted disc with a 16px letter read as a broken image. The App Store never has a
    // missing icon; the nearest thing it draws is a monogram on a translucent white over the colour.
    const view = render(<SourceIcon source={{ ...STIX, iconUrl: '' }} size='hero' />)
    const icon = view.container.querySelector('[data-slot="source-icon"]')

    expect(icon).toHaveClass('bg-tint-foreground/20')
    expect(icon).not.toHaveClass('bg-muted')
    expect(icon?.querySelector('[data-slot="source-icon-fallback"]')).toHaveClass(
      'text-4xl',
      'lg:text-5xl',
      'text-tint-foreground'
    )
  })

  it('is a squircle as an app’s icon is, never a circle, and shows the initial under the artwork', () => {
    const view = render(<SourceIcon source={STIX} />)

    expect(view.container.querySelector('[data-slot="source-icon"]')).toHaveClass('rounded-icon', 'bg-muted')
    expect(view.container.querySelector('[data-slot="source-icon"]')).not.toHaveClass('rounded-full')
    expect(view.container.querySelector('[data-slot="source-icon-fallback"]')?.textContent).toBe('S')
  })

  it('hides itself once it has failed to load, so the tile and the initial under it show in every browser', () => {
    const view = render(<SourceIcon source={STIX} />)
    const image = view.container.querySelector('[data-slot="source-icon-image"]')

    expect(image).toHaveClass('data-broken:invisible')
    expect(image).not.toHaveAttribute('data-initial')
    expect(image).not.toHaveClass('before:bg-muted', 'after:content-[attr(data-initial)]')
  })

  it('takes the initial away once the picture is there, which may be see-through', () => {
    const view = render(<SourceIcon source={STIX} />)

    expect(view.container.querySelector('[data-slot="source-icon-fallback"]')).toHaveClass(
      'peer-[[data-loaded]:not([data-broken])]/art:invisible'
    )
    // The rule reads the sibling before it.
    expect(
      view.container.querySelector('[data-slot="source-icon-image"] ~ [data-slot="source-icon-fallback"]')
    ).not.toBeNull()
    expect(view.container.querySelector('[data-slot="source-icon-image"]')).toHaveClass('peer/art')
  })

  it('shows the initial of a mature source and asks for no picture, since nothing here lifts a blur', () => {
    const view = render(<SourceIcon source={{ ...STIX, sensitive: true }} />)

    expect(view.container.querySelector('img')).toBeNull()
    expect(view.container.querySelector('[data-slot="source-icon-fallback"]')?.textContent).toBe('S')
  })

  it('asks the optimiser for two widths for a tile, and for the size it is painted at in a hero', () => {
    const tile = render(<SourceIcon source={STIX} />)
    const small = tile.container.querySelector('[data-slot="source-icon-image"]')
    expect(small?.getAttribute('srcset')?.match(/\bw=\d+/g)).toEqual(['w=96', 'w=256'])
    expect(small).not.toHaveAttribute('sizes')
    tile.unmount()

    const hero = render(<SourceIcon source={STIX} size='hero' />)
    expect(hero.container.querySelector('[data-slot="source-icon-image"]')).toHaveAttribute(
      'sizes',
      '(min-width: 1000px) 194px, 128px'
    )
  })

  it('has no axe violations', async () => {
    const view = render(<SourceIcon source={FRINGE} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
