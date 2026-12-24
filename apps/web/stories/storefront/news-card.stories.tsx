import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { DELTA, LABEL_WORDS, NEWS } from '@altshelf/constants/test-support/catalog'
import { GetButton } from '@/components/storefront/get-flow'
import { Lockup } from '@/components/storefront/lockup'
import { NewsCard } from '@/components/storefront/news-card'
import { appTarget } from '@/modules/storefront/get-links'

/**
 * The story card. The ground is the publisher's colour for the item through the tint pair, and the key colour
 * where the feed sent none; the app the item is about sits beneath it as an ordinary row.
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

/** Artwork, a caption, a destination and the publisher's colour. */
export const Default: Story = {}

/** No artwork, no caption, nowhere to go and no colour: the shape a bare feed entry takes, on the key colour. */
export const TextOnly: Story = { args: { item: NEWS[1]! } }

/** The item names an app, so the page hands its row in and it sits beneath the card. */
export const WithTheApp: Story = {
  args: {
    app: (
      <Lockup
        listing={DELTA}
        size={48}
        action={<GetButton target={appTarget(DELTA)} label='Get' />}
        labelWords={LABEL_WORDS}
        href='/apps/com.rileytestut.Delta'
      />
    )
  }
}

/** The news pages' grid (§19.3): one column on a phone, two on a tablet, three on a desktop. */
export const AGrid: Story = {
  decorators: [(Story) => <Story />],
  render: () => (
    <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
      {[...NEWS, ...NEWS, NEWS[0]!].map((item, index) => (
        <NewsCard key={`${item.id}-${index}`} item={item} />
      ))}
    </div>
  )
}
