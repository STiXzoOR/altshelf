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

  it('shows the trust level and the health of the feed', () => {
    renderCard()

    expect(screen.getByText('Developer')).toBeInTheDocument()
    expect(screen.getByText('Updating normally')).toBeInTheDocument()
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
})
