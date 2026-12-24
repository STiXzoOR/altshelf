import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CLIP, DELTA, DELTA_BETA, DOLPHIN, LABEL_WORDS, PROVENANCE } from '@altshelf/constants/test-support/catalog'
import { PicksCard } from '@/components/storefront/picks-card'

const meta: Meta<typeof PicksCard> = {
  title: 'Storefront/Picks card',
  component: PicksCard,
  parameters: { layout: 'padded' },
  args: {
    eyebrow: 'STiX Apps',
    title: 'Picks from STiX Apps',
    href: '/sources/stix',
    listings: [DELTA, CLIP, DOLPHIN],
    sourceSlug: 'stix',
    getLabel: 'Get',
    hrefFor: (bundleId) => `/apps/${bundleId}`,
    labelWords: LABEL_WORDS
  }
}

export default meta
type Story = StoryObj<typeof PicksCard>

export const BesideACard: Story = { render: (args) => <PicksCard {...args} className='max-w-xl' /> }

/** With the row to itself it has two columns, and no hairline under the last row of either. */
export const Alone: Story = { args: { listings: [DELTA, CLIP, DOLPHIN, DELTA_BETA] } }

/** An odd one is alone in the last row, and the row over it keeps its hairlines. */
export const AloneWithFive: Story = { args: { listings: [DELTA, CLIP, DOLPHIN, DELTA_BETA, PROVENANCE] } }
