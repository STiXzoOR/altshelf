import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import {
  CLIP,
  DELTA,
  DELTA_BETA,
  DOLPHIN,
  LABEL_WORDS,
  PROVENANCE,
  STIX
} from '@altshelf/constants/test-support/catalog'
import { SourceSpotlight } from '@/components/storefront/source-spotlight'
import { render } from '../../helpers/render'

const HEADER = 'https://raw.githubusercontent.com/example/altsource/main/header.png'

const props = {
  source: STIX,
  href: '/sources/stix',
  headerUrl: HEADER,
  tint: 'oklch(0.55 0.15 250)',
  line: 'Emulators and utilities',
  eyebrow: 'Source spotlight',
  listings: [DELTA, CLIP, DOLPHIN, DELTA_BETA, PROVENANCE],
  addButton: <button type='button'>Add</button>,
  getLabel: 'Get',
  hrefFor: (bundleId: string) => `/apps/${bundleId}`,
  labelWords: LABEL_WORDS
} as const

function slotIn(container: HTMLElement, slot: string): HTMLElement {
  const part = container.querySelector(`[data-slot="${slot}"]`)
  if (part === null) {
    throw new Error(`no ${slot} rendered`)
  }
  return part as HTMLElement
}

describe('source-spotlight', () => {
  it('shows the source’s header, its icon and its own words, and leads to it', () => {
    const view = render(<SourceSpotlight {...props} />)
    const image = slotIn(view.container, 'source-spotlight-header').querySelector('img')

    expect(image?.getAttribute('src')).toContain(encodeURIComponent(HEADER))
    expect(image).toHaveAttribute('alt', '')
    expect(slotIn(view.container, 'source-icon')).toBeInTheDocument()
    expect(slotIn(view.container, 'source-spotlight-eyebrow')).toHaveTextContent('Source spotlight')
    expect(slotIn(view.container, 'source-spotlight-line')).toHaveTextContent('Emulators and utilities')
    const heading = screen.getByRole('heading', { level: 2, name: 'STiX Apps' })
    expect(within(heading).getByRole('link')).toHaveAttribute('href', '/sources/stix')
  })

  it('has the source’s Add beside its link, and five of its apps with their Get', () => {
    const view = render(<SourceSpotlight {...props} />)

    expect(screen.getByRole('button', { name: 'Add' }).closest('a')).toBeNull()
    const list = screen.getByRole('list', { name: 'STiX Apps' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(5)
    expect(within(list).getByRole('link', { name: /Clip/ })).toHaveAttribute('href', '/apps/com.rileytestut.Clip')
    expect(within(list).getByRole('button', { name: 'Get Clip' })).toBeInTheDocument()
    // White on the publisher's colour, the labels too.
    expect(view.container.querySelector('[data-slot="lockup-label"]')).toHaveClass('text-white')
  })

  it('is painted from its own colour and its apps’, each darkened until white reads on it', () => {
    const view = render(<SourceSpotlight {...props} tint='oklch(0.95 0.15 100)' />)
    const ground = slotIn(view.container, 'source-spotlight-ground').getAttribute('style')

    expect(ground).toContain('radial-gradient')
    expect(ground).not.toContain('oklch(0.95 0.15 100)')
    expect(slotIn(view.container, 'source-spotlight')).toHaveClass('bg-tint', 'text-white')
  })

  it('stands on the key colour when nobody gave it one', () => {
    const { tint: _, ...plain } = props
    const view = render(<SourceSpotlight {...plain} listings={[CLIP]} />)

    expect(view.container.querySelector('[data-slot="source-spotlight-ground"]')).toBeNull()
    expect(slotIn(view.container, 'source-spotlight').style.getPropertyValue('--tint')).toBe('')
  })

  it('has the header beside the words, and over them on a phone', () => {
    const view = render(<SourceSpotlight {...props} />)

    expect(slotIn(view.container, 'source-spotlight')).toHaveClass('grid', 'grid-cols-[1fr_1.2fr]', 'phone:grid-cols-1')
    expect(slotIn(view.container, 'source-spotlight-header')).toHaveClass('phone:aspect-2/1')
    // One app would make a strip of the picture.
    expect(slotIn(view.container, 'source-spotlight')).toHaveClass('min-h-75', 'phone:min-h-0')
    // No word and no glass ever lies on the picture, so white art cannot wash them out.
    expect(slotIn(view.container, 'source-spotlight-header').contains(slotIn(view.container, 'lockup'))).toBe(false)
    expect(slotIn(view.container, 'source-spotlight-words')).not.toHaveClass('absolute')
  })

  it('gives the name a phone’s whole width, with the Add under it, so that no word is broken in two', () => {
    const view = render(<SourceSpotlight {...props} />)

    expect(slotIn(view.container, 'source-spotlight-words')).toHaveClass(
      "phone:[grid-template-areas:'head_head'_'line_add'_'apps_apps']"
    )
    expect(slotIn(view.container, 'source-spotlight-title')).not.toHaveClass('break-words')
  })

  it.each([
    ['OatmealDome’s AltStore Source', 'phone:text-title-2', 'line-clamp-2'],
    // Fifteen letters would not fit a small phone at the larger size.
    ['Lagerinredningar AB', 'phone:text-title-3', 'line-clamp-2'],
    // And no size fits this one, which then ends in the dots of one line.
    ['Donaudampfschifffahrtsgesellschaft', 'phone:text-title-3', 'truncate']
  ])('sets %s so that its longest word fits', (name, size, cut) => {
    const view = render(<SourceSpotlight {...props} source={{ ...props.source, name }} />)

    expect(slotIn(view.container, 'source-spotlight-title')).toHaveClass(size, cut)
  })

  it('when its header fails to load, it shows its ground and no broken image', () => {
    const view = render(<SourceSpotlight {...props} />)
    const header = slotIn(view.container, 'source-spotlight-header')
    const image = header.querySelector('img')
    if (image === null) {
      throw new Error('no header rendered')
    }
    fireEvent.error(image)

    expect(header.querySelector('img')).toBeNull()
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = render(<SourceSpotlight {...props} />)

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
