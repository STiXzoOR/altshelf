import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CLIP, DELTA, LABEL_WORDS, LISTINGS } from '@altshelf/constants/test-support/catalog'
import { SearchCard } from '@/components/storefront/search-card'

/**
 * `apps.apple.com`'s search result (spec §20.6): the icon, the name and the line under it, the View pill, and three
 * of the phone's screenshots in thirds. One column below `lg`, three from it, as the search page lays them.
 */
const meta: Meta<typeof SearchCard> = {
  title: 'Storefront/Search card',
  component: SearchCard,
  parameters: { layout: 'padded' },
  args: { listing: DELTA, label: 'View', labelWords: LABEL_WORDS, revealLabel: 'Show', href: '/apps/delta' }
}

export default meta
type Story = StoryObj<typeof SearchCard>

export const Default: Story = {}

/** A publisher that sent no pictures: the row alone. */
export const WithoutScreenshots: Story = { args: { listing: CLIP } }

/** The tablet's pictures in halves, when those are all there are. */
export const TabletOnly: Story = {
  args: {
    listing: {
      ...DELTA,
      app: { ...DELTA.app, screenshots: (DELTA.app.screenshots ?? []).filter((shot) => shot.device === 'ipad') }
    }
  }
}

/** The search page's grid: one column below `lg`, three at 24 × 20 from it. */
export const InAGrid: Story = {
  render: () => (
    <ul className='grid grid-cols-1 gap-y-6 lg:grid-cols-3 lg:gap-x-5'>
      {LISTINGS.map((listing) => (
        <li key={listing.app.bundleId} className='min-w-0'>
          <SearchCard
            listing={listing}
            label='View'
            labelWords={LABEL_WORDS}
            revealLabel='Show'
            href={`/apps/${encodeURIComponent(listing.app.bundleId)}`}
          />
        </li>
      ))}
    </ul>
  )
}
