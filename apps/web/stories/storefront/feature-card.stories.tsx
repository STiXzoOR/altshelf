import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CLIP, DELTA, PROVENANCE } from '@altshelf/constants/test-support/catalog'
import { FeatureCard } from '@/components/storefront/feature-card'
import { Shelf } from '@/components/storefront/shelf'

/**
 * The Today card. One link over the whole card, so the lockup at the bottom is words rather than a second target.
 * The eyebrow is a tab in the corner, as the App Store's "NOW AVAILABLE" is.
 */
const meta: Meta<typeof FeatureCard> = {
  title: 'Storefront/Feature card',
  component: FeatureCard,
  parameters: { layout: 'padded' },
  args: { listing: DELTA, eyebrow: 'Games', actionLabel: 'View', href: '/apps/delta' },
  decorators: [
    (Story) => (
      <div className='max-w-sm'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof FeatureCard>

export const Default: Story = {}

/** No screenshots but a tint, so the publisher's colour is the ground and the icon sits large on it. */
export const OnlyATint: Story = { args: { listing: PROVENANCE, eyebrow: 'Games', href: '/apps/provenance' } }

/** No screenshots and no tint: the key colour is the ground. */
export const NothingFromThePublisher: Story = {
  args: { listing: CLIP, eyebrow: 'Utilities', href: '/apps/clip' }
}

/** Artwork from a flagged source, blurred until the reader lifts it. Toggle `html[data-nsfw]` to see the control. */
export const Sensitive: Story = {
  args: { listing: { ...DELTA, app: { ...DELTA.app, sensitive: true } }, revealLabel: 'Show this artwork' }
}

/** The featured shelf on the home: one card on a phone, two on a tablet, three on a desktop (§19.3). */
export const OnAShelf: Story = {
  decorators: [(Story) => <Story />],
  render: () => (
    <Shelf label='Featured' columns='shelf-cols-1 sm:shelf-cols-2 lg:shelf-cols-3'>
      {[DELTA, PROVENANCE, CLIP, DELTA].map((listing, index) => (
        <div key={`${listing.app.bundleId}-${index}`}>
          <FeatureCard
            listing={listing}
            eyebrow={listing.app.category === 'games' ? 'Games' : 'Utilities'}
            actionLabel='View'
            href={`/apps/${encodeURIComponent(listing.app.bundleId)}`}
          />
        </div>
      ))}
    </Shelf>
  )
}
