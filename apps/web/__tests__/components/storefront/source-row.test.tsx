import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { STIX } from '@altshelf/constants/test-support/catalog'
import { SourceRow } from '@/components/storefront/source-row'
import { render } from '../../helpers/render'

const props = {
  source: STIX,
  href: '/sources/stix',
  appCountLabel: '42 apps',
  trustLabels: { official: 'Official', developer: 'Developer', community: 'Community', unverified: 'Unverified' },
  flagLabels: { tweaked: 'Tweaked build', jailbreak: 'Needs a jailbreak', nsfw: 'Mature' }
} as const

describe('source-row', () => {
  it('is one link, with who runs the source as a badge at its end', () => {
    const view = render(<SourceRow {...props} />)
    const link = screen.getByRole('link', { name: /STiX Apps/ })

    expect(link).toHaveAttribute('href', '/sources/stix')
    expect(link).toHaveAttribute('data-slot', 'source-row')
    expect(view.container.querySelector('[data-slot="trust-badge"]')).toHaveTextContent('Developer')
  })

  it('has its Add beside the link and not in it, and says who runs it in its second line instead', () => {
    const view = render(<SourceRow {...props} action={<button type='button'>Add</button>} />)
    const link = screen.getByRole('link', { name: /STiX Apps/ })

    expect(link.contains(screen.getByRole('button', { name: 'Add' }))).toBe(false)
    // The whole row is the link's, and the button stands over it.
    expect(link).toHaveClass('after:absolute', 'after:inset-0')
    expect(view.container.querySelector('[data-slot="source-row-action"]')).toHaveClass('relative', 'z-1')
    expect(view.container.querySelector('[data-slot="source-row-line"]')).toHaveTextContent('Developer · 42 apps')
    expect(view.container.querySelector('[data-slot="trust-badge"]')).toBeNull()
  })

  it('says what a reviewer warns of before how much it carries, with its Add and without', () => {
    const source = { ...STIX, flags: ['jailbreak', 'tweaked'] } as const
    const view = render(<SourceRow {...props} source={source} action={<button type='button'>Add</button>} />)
    expect(view.container.querySelector('[data-slot="source-row-line"]')).toHaveTextContent(
      'Developer · Needs a jailbreak · Tweaked build · 42 apps'
    )
    view.unmount()

    const plain = render(<SourceRow {...props} source={source} />)
    expect(plain.container.querySelector('[data-slot="source-row-line"]')).toHaveTextContent(
      'Needs a jailbreak · Tweaked build · 42 apps'
    )
  })

  it('has no axe violations, with its Add and without', async () => {
    const add = <button type='button'>Add</button>
    for (const action of [undefined, add]) {
      const view = render(<SourceRow {...props} action={action} />)

      expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
      view.unmount()
    }
  })
})
