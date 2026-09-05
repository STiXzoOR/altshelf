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
const FLAGS = { nsfw: 'Adult', tweaked: 'Tweaked', jailbreak: 'Jailbreak' }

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
      flagLabels={FLAGS}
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

  it('draws the mark at the chart card’s icon size, as apps.apple.com does', () => {
    const view = renderCard()

    // The App Store's chart card icon measures 57px in a 192px card; `size-14` is 56.
    expect(view.container.querySelector('[data-slot="chart-card-icon"] > span')).toHaveClass('size-14')
  })

  it('shows the trust level and the health of the feed', () => {
    renderCard()

    expect(screen.getByText('Developer')).toBeInTheDocument()
    expect(screen.getByText('Updating normally')).toBeInTheDocument()
  })

  it('keeps the health to its dot at every size, so the meta stays one line as a chart card’s sub line is', () => {
    // From `lg` the dot spelt out "Online" beside the trust badge, and with a flag after it the card's meta ran to
    // two lines; apps.apple.com's chart card carries one line under the name. The words stay for a reader.
    const view = renderCard()
    const label = view.container.querySelector('[data-slot="health-dot-label"]')

    expect(label).toHaveClass('sr-only')
    expect(label).not.toHaveClass('lg:not-sr-only')
  })

  it('names every flag a reviewer set', () => {
    renderCard(FRINGE)

    expect(screen.getByText('Tweaked')).toBeInTheDocument()
    expect(screen.getByText('Adult')).toBeInTheDocument()
  })

  it('shows no flags at all for a source that carries none', () => {
    const view = renderCard()

    expect(view.container.querySelector('[data-slot="source-card-flags"]')).toBeNull()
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
          flagLabels={FLAGS}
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
          flagLabels={FLAGS}
          actionLabel='Voir'
        />
      )

      expect(view.container.querySelector('[data-slot="chart-card-action"]')).toHaveTextContent('Voir')
    })
  })
})
