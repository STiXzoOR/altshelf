import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { NEWS } from '@altshelf/constants/test-support/catalog'
import { NewsCard } from '@/components/storefront/news-card'

/**
 * The ground is the key colour in both schemes. Publishers send a colour with their news and this used to paint
 * it; ADR 0036 removed that, so the contrast of the words is decided once by the theme.
 */
const meta: Meta<typeof NewsCard> = {
  title: 'Storefront/News card',
  component: NewsCard,
  parameters: { layout: 'padded' },
  args: { item: NEWS[0]! },
  decorators: [
    (Story) => (
      <div className='max-w-md'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof NewsCard>

export const Default: Story = {}

/** No artwork, no caption and nowhere to go: the shape a bare feed entry takes. */
export const TextOnly: Story = { args: { item: NEWS[1]! } }
