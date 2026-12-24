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
  flagLabels: { tweaked: 'Tweaked', jailbreak: 'Jailbreak', nsfw: 'Sensitive' },
  addLabel: 'Add'
} as const

describe('source-row', () => {
  it('has its Add beside the link and not in it, and the link covers the row', () => {
    const view = render(<SourceRow {...props} />)
    const link = screen.getByRole('link', { name: /STiX Apps/ })

    expect(link).toHaveAttribute('href', '/sources/stix')
    expect(link).toHaveClass('after:absolute', 'after:inset-0')
    expect(link.contains(screen.getByRole('button', { name: 'Add STiX Apps' }))).toBe(false)
    expect(view.container.querySelector('[data-slot="trust-badge"]')).toHaveTextContent('Developer')
  })

  it('says what a reviewer warns of before how much it carries', () => {
    render(<SourceRow {...props} source={{ ...STIX, flags: ['jailbreak', 'tweaked'] }} />)

    expect(screen.getByRole('link')).toHaveTextContent('Jailbreak · Tweaked · 42 apps')
  })

  it('has no axe violations', async () => {
    const view = render(<SourceRow {...props} />)

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
