import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { NEWS, STIX } from '@altshelf/constants/test-support/catalog'
import { NewsCard } from '@/components/storefront/news-card'
import { SourceIcon } from '@/components/storefront/source-icon'

/** One item of the news: its picture, who published it, its title and two lines of its words. */
const meta: Meta<typeof NewsCard> = {
  title: 'Storefront/News card',
  component: NewsCard,
  parameters: { layout: 'padded' },
  args: {
    item: NEWS[0]!,
    href: '/news/stix/delta-1-7',
    byline: 'STiX Apps',
    bylineIcon: <SourceIcon source={STIX} />,
    revealLabel: 'Show this artwork'
  },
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

/** No picture, no caption and no colour, which is what a bare feed entry has: the source's icon on the key colour. */
export const WithoutAPicture: Story = { args: { item: NEWS[1]!, icon: <SourceIcon source={STIX} size='hero' /> } }

/** On a source's own pages the reader knows whose it is, and the line says the day. */
export const WithTheDay: Story = { args: { byline: '2 September 2026', bylineIcon: undefined } }

export const Mature: Story = { args: { item: { ...NEWS[0]!, sensitive: true } } }
