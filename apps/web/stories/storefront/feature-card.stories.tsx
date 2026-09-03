import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CLIP, DELTA } from '@altshelf/constants/test-support/catalog'
import { FeatureCard } from '@/components/storefront/feature-card'

/** The Today card. One link over the whole card, so the row at the bottom is a lockup rather than a second target. */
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

/** No screenshots published, so the icon carries the card. */
export const WithoutArtwork: Story = { args: { listing: CLIP, eyebrow: 'Utilities', href: '/apps/clip' } }
