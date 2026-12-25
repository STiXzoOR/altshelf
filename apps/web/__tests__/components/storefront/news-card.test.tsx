import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { NEWS } from '@altshelf/constants/test-support/catalog'
import { NewsCard } from '@/components/storefront/news-card'
import { render } from '../../helpers/render'

/** One item of the news as a card: its picture, who published it, its title and a line of its words. */
const [WITH_PICTURE, BARE] = NEWS

const shared = { href: '/news/stix/delta-1-7', byline: 'STiX Apps', revealLabel: 'Show this artwork' }

const slotIn = (container: Element, slot: string): HTMLElement => {
  const part = container.querySelector<HTMLElement>(`[data-slot="${slot}"]`)
  if (part === null) {
    throw new Error(`no ${slot} rendered`)
  }
  return part
}

describe('news-card', () => {
  it('is one link over the whole card, named by its title, to the item’s own page', () => {
    const view = render(<NewsCard item={WITH_PICTURE!} {...shared} />)
    const link = screen.getByRole('link', { name: 'Delta 1.7 brings Nintendo DS support' })

    expect(link).toHaveAttribute('href', '/news/stix/delta-1-7')
    expect(link).toHaveClass('after:absolute', 'after:inset-0')
    expect(slotIn(view.container, 'news-card')).toHaveClass('relative')
  })

  it('is on the card colour with the approved corners, its picture at three to two', () => {
    const view = render(<NewsCard item={WITH_PICTURE!} {...shared} />)

    expect(slotIn(view.container, 'news-card')).toHaveClass('rounded-4xl', 'phone:rounded-3xl', 'bg-card', 'min-w-0')
    expect(slotIn(view.container, 'news-card-media')).toHaveClass('aspect-3/2', 'bg-tint')
    expect(slotIn(view.container, 'news-card-image')).toHaveClass('object-cover')
    expect(slotIn(view.container, 'news-card-image')).toHaveAttribute('sizes')
  })

  it('puts no word on the picture: who published it, the title and two lines are under it', () => {
    const view = render(<NewsCard item={WITH_PICTURE!} {...shared} bylineIcon={<span data-testid='icon' />} />)
    const media = slotIn(view.container, 'news-card-media')

    expect(media).toHaveTextContent('')
    expect(slotIn(view.container, 'news-card-byline')).toHaveTextContent('STiX Apps')
    expect(slotIn(view.container, 'news-card-byline')).toContainElement(screen.getByTestId('icon'))
    expect(slotIn(view.container, 'news-card-title')).toHaveClass('line-clamp-2')
    expect(slotIn(view.container, 'news-card-caption')).toHaveClass('line-clamp-2', 'text-muted-foreground')
  })

  it('lays the publisher’s words out in their own direction', () => {
    const view = render(<NewsCard item={WITH_PICTURE!} {...shared} />)

    expect(slotIn(view.container, 'news-card-title')).toHaveAttribute('dir', 'auto')
    expect(slotIn(view.container, 'news-card-caption')).toHaveAttribute('dir', 'auto')
  })

  it('has no line for a caption or a byline that is not there', () => {
    const view = render(<NewsCard item={BARE!} {...shared} byline='' />)

    expect(view.container.querySelector('[data-slot="news-card-caption"]')).toBeNull()
    expect(view.container.querySelector('[data-slot="news-card-byline"]')).toBeNull()
  })

  it('has its title at the level the page gives it', () => {
    render(<NewsCard item={BARE!} {...shared} level={3} />)

    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('AltStore PAL is open in France')
  })

  it('has the item’s colour as its ground through the tint pair, or the key colour', () => {
    const tinted = render(<NewsCard item={WITH_PICTURE!} {...shared} />)
    expect(slotIn(tinted.container, 'news-card-media').style.getPropertyValue('--tint')).toMatch(
      /^oklch\(0\.[0-4]\d* 0\.18 290\)$/
    )

    const plain = render(<NewsCard item={BARE!} {...shared} />)
    expect(slotIn(plain.container, 'news-card-media').style.getPropertyValue('--tint')).toBe('')
  })

  it('stands the icon it is handed where there is no picture, and only there', () => {
    const icon = <span data-testid='art'>icon</span>
    const bare = render(<NewsCard item={BARE!} {...shared} icon={icon} />)
    expect(slotIn(bare.container, 'news-card-icon')).toContainElement(screen.getByTestId('art'))
    bare.unmount()

    const view = render(<NewsCard item={WITH_PICTURE!} {...shared} icon={icon} />)
    expect(view.container.querySelector('[data-slot="news-card-icon"]')).toBeNull()
  })

  it('covers a mature picture until the reader asks, by a control beside the link and over it', () => {
    const calm = render(<NewsCard item={WITH_PICTURE!} {...shared} />)
    expect(calm.container.querySelector('[data-slot="sensitive"]')).toBeNull()
    calm.unmount()

    const view = render(<NewsCard item={{ ...WITH_PICTURE!, sensitive: true }} {...shared} />)
    const reveal = slotIn(view.container, 'sensitive-reveal')

    expect(slotIn(view.container, 'sensitive')).toContainElement(slotIn(view.container, 'news-card-image'))
    expect(reveal).toHaveTextContent('Show this artwork')
    expect(reveal.closest('a')).toBeNull()
    expect(slotIn(view.container, 'news-card-media')).toHaveClass('[&_[data-slot=sensitive-reveal]]:z-1')
  })

  it('has no axe violations', async () => {
    const view = render(<NewsCard item={{ ...WITH_PICTURE!, sensitive: true }} {...shared} />)

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
