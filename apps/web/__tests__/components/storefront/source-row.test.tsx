import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { FRINGE, LABEL_WORDS, STIX } from '@altshelf/constants/test-support/catalog'
import { SourceRow } from '@/components/storefront/source-row'
import { render } from '../../helpers/render'

const props = {
  source: STIX,
  href: '/sources/stix',
  appCountLabel: '42 apps',
  trustLabels: { official: 'Official', developer: 'Developer', community: 'Community', unverified: 'Unverified' },
  healthLabels: { healthy: 'Online', degraded: 'Couldn’t be read', unreachable: 'Couldn’t be read' },
  labelWords: LABEL_WORDS
}

describe('source-row', () => {
  it('is one link, named by the source, that covers the row', () => {
    render(<SourceRow {...props} />)
    const link = screen.getByRole('link', { name: 'STiX Apps' })

    expect(link).toHaveAttribute('href', '/sources/stix')
    expect(link).toHaveClass('after:absolute', 'after:inset-0')
  })

  it('has its Add over the link and not in it', () => {
    render(<SourceRow {...props} action={<button type='button'>Add</button>} />)
    const add = screen.getByRole('button', { name: 'Add' })

    expect(add.closest('a')).toBeNull()
    expect(add.closest('[data-slot="source-row-action"]')).toHaveClass('relative', 'z-1')
  })

  it('labels a source that calls itself mature, though no reviewer has', () => {
    render(<SourceRow {...props} source={{ ...STIX, sensitive: true }} />)

    expect(screen.getByText('Mature')).toBeInTheDocument()
  })

  it('says once that a source is official to a reader who hears it', () => {
    render(<SourceRow {...props} source={{ ...STIX, trust: 'official' }} />)

    expect(screen.queryByRole('img', { name: 'Official' })).toBeNull()
    expect(screen.getByText('Official · 42 apps')).toBeInTheDocument()
  })

  it('lets a publisher’s words run in the direction of their own script', () => {
    render(<SourceRow {...props} isCard source={{ ...STIX, name: 'سەرچاوە', subtitle: 'یاریەکی خۆش' }} />)

    expect(screen.getByRole('link', { name: 'سەرچاوە' })).toHaveAttribute('dir', 'auto')
    expect(screen.getByText('یاریەکی خۆش')).toHaveAttribute('dir', 'auto')
  })

  it('has two lines for a name on a card, which is narrow on an iPad, and one in a list', () => {
    const card = render(<SourceRow {...props} isCard />)
    expect(screen.getByRole('link', { name: 'STiX Apps' })).toHaveClass('line-clamp-2', 'phone:line-clamp-1')
    card.unmount()

    render(<SourceRow {...props} />)
    expect(screen.getByRole('link', { name: 'STiX Apps' })).toHaveClass('line-clamp-1')
  })

  it('says the whole count on a card, whose words are longer in German', () => {
    render(<SourceRow {...props} isCard />)

    const line = screen.getByText('Developer · 42 apps')
    expect(line).not.toHaveClass('phone:truncate')
    // The count moves to the next line whole.
    expect(line.textContent).toBe('Developer · 42\u00a0apps')
  })

  it('has a hairline as a row, and none as a card', () => {
    const view = render(<SourceRow {...props} rule isCard />)

    expect(view.container.querySelector('[data-slot="source-row"]')).toHaveClass('before:hidden', 'phone:before:block')
  })

  it('has no axe violations', async () => {
    const view = render(<SourceRow {...props} source={FRINGE} isCard action={<button type='button'>Add</button>} />)

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
