import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { FRINGE, STIX } from '@altshelf/constants/test-support/catalog'
import { SourceCard } from '@/components/storefront/source-card'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** One publisher, as a row in the hub's directory. */

const TRUST = { official: 'Official', developer: 'Developer', community: 'Community', unverified: 'Unverified' }
const HEALTH = { healthy: 'Updating normally', degraded: 'Last update failed', unreachable: 'Feed unreachable' }
const LABELS = {
  mature: 'Mature',
  tweaked: 'Tweaked build',
  jailbreak: 'Needs a jailbreak',
  beta: 'Beta',
  'pal-only': 'AltStore PAL only',
  patreon: 'Patreon'
}

beforeEach(() => stubMatchMediaAtWidth(1280))
afterEach(() => vi.unstubAllGlobals())

function renderCard(source = STIX) {
  return render(
    <SourceCard
      source={source}
      href={`/sources/${source.slug}`}
      appCountLabel={`${source.appCount} apps`}
      trustLabels={TRUST}
      healthLabels={HEALTH}
      labelWords={LABELS}
      actionLabel='View'
    />
  )
}

describe('source-card', () => {
  it('is the link itself rather than a wrapper around one', () => {
    const view = renderCard()

    expect(screen.getByRole('link')).toBe(view.container.querySelector('[data-slot="source-card"]'))
  })

  it('takes the app count already worded, because a number and a noun do not agree in every language', () => {
    // "1 apps" is what a bare count and a hard-coded noun produce. The page pluralises; the card renders.
    renderCard(FRINGE)

    expect(screen.getByText('1 apps')).toBeInTheDocument()
  })

  it('fills the chart card’s icon box with the round mark, as the App Store’s icon fills two fifths of the card', () => {
    const view = renderCard()

    expect(view.container.querySelector('[data-slot="chart-card-icon"] > [data-slot="source-icon"]')).toHaveClass(
      'size-full'
    )
  })

  it("says the trust level as the card's second line, in words rather than a badge", () => {
    // Top Charts' card carries the name and one line; a directory of publishers needs the trust too, so it sits as
    // one more subhead line under the count — words in the secondary label, not a pill in a colour.
    const view = renderCard()
    const meta = view.container.querySelector('[data-slot="chart-card-meta"]')

    expect(meta).toHaveTextContent('Developer')
    expect(meta).toHaveClass('text-subhead', 'text-muted-foreground', 'line-clamp-1')
    expect(view.container.querySelector('[data-slot="trust-badge"]')).toBeNull()
  })

  it('shows the health only when something is wrong with the feed, as the App Store marks nothing that is fine', () => {
    const healthy = renderCard()
    expect(healthy.container.querySelector('[data-slot="health-dot"]')).toBeNull()
    expect(screen.queryByText('Updating normally')).toBeNull()
    healthy.unmount()

    const unreachable = renderCard(FRINGE)
    expect(unreachable.container.querySelector('[data-slot="chart-card-meta"] [data-slot="health-dot"]')).not.toBeNull()
    // The dot alone on the line; its words stay for a reader.
    expect(screen.getByText('Feed unreachable')).toHaveClass('sr-only')
  })

  const labelsIn = (view: ReturnType<typeof render>) =>
    [...view.container.querySelectorAll('[data-slot="lockup-label"]')].map((label) => label.textContent)

  it('says what the source is labelled in the badges every other page has, and the trust alone on its line', () => {
    const view = renderCard(FRINGE)

    expect(labelsIn(view)).toEqual(['Mature', 'Tweaked build'])
    expect(view.container.querySelector('[data-slot="chart-card-meta"]')?.textContent).toMatch(/Unverified$/)
  })

  it('labels one that is mature by its own feed, with no flag of a reviewer’s', () => {
    expect(labelsIn(renderCard({ ...STIX, sensitive: true }))).toEqual(['Mature'])
  })

  it('shows no label for a source that carries none', () => {
    const view = renderCard()

    expect(labelsIn(view)).toEqual([])
    expect(view.container.querySelector('[data-slot="chart-card-meta"]')?.textContent).toMatch(/^Developer$/)
  })

  it('has no axe violations', async () => {
    const view = renderCard(FRINGE)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })

  /** Milestone 4b: the chart-card shape (§19.6), so the directory is Top Charts for publishers. */
  describe('as a chart card', () => {
    it('is a chart card with the round mark centred in it', () => {
      const view = renderCard()

      expect(view.container.querySelector('[data-slot="chart-card-body"]')).not.toBeNull()
      expect(view.container.querySelector('[data-slot="chart-card-icon"] [data-slot="source-icon"]')).not.toBeNull()
      expect(view.container.querySelector('[data-slot="chart-card-name"]')).toHaveTextContent('STiX Apps')
    })

    it('carries what a reviewer decided as data, for a filter to read', () => {
      const card = renderCard(FRINGE).container.querySelector('[data-slot="source-card"]') as HTMLElement

      expect(card.dataset['trust']).toBe('unverified')
      expect(card.dataset['health']).toBe('unreachable')
    })

    it('shows a rank when the directory is ranked', () => {
      const view = render(
        <SourceCard
          source={STIX}
          href='/sources/stix'
          appCountLabel='42 apps'
          trustLabels={TRUST}
          healthLabels={HEALTH}
          labelWords={LABELS}
          actionLabel='View'
          rank={1}
        />
      )

      expect(view.container.querySelector('[data-slot="chart-card-rank"]')).toHaveTextContent('1')
    })

    it('says View in the caller’s words, as Top Charts does', () => {
      const view = render(
        <SourceCard
          source={STIX}
          href='/sources/stix'
          appCountLabel='42 apps'
          trustLabels={TRUST}
          healthLabels={HEALTH}
          labelWords={LABELS}
          actionLabel='Voir'
        />
      )

      expect(view.container.querySelector('[data-slot="chart-card-action"]')).toHaveTextContent('Voir')
    })
  })
})
