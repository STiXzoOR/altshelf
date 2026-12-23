import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CLIP, DELTA, LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import { EditorialCard } from '@/components/storefront/editorial-card'
import { HeroStrip } from '@/components/storefront/hero-strip'

/** The hero carousel's island: the strip and the ambient background, joined by the card the strip is on. */
const meta: Meta<typeof HeroStrip> = {
  title: 'Storefront/Hero strip',
  component: HeroStrip,
  parameters: { layout: 'fullscreen' },
  args: {
    artworks: [DELTA.app.screenshots?.[0]?.url, CLIP.app.iconUrl],
    label: 'Featured'
  },
  decorators: [
    (Story) => (
      <main className='relative isolate px-10 pt-16'>
        <Story />
      </main>
    )
  ],
  render: (args) => (
    <HeroStrip {...args}>
      {[DELTA, CLIP].map((listing) => (
        <div key={listing.app.bundleId}>
          <EditorialCard
            variant='expanded'
            listing={listing}
            eyebrow='Featured'
            pill='View'
            labelWords={LABEL_WORDS}
            href={`/apps/${encodeURIComponent(listing.app.bundleId)}`}
          />
        </div>
      ))}
    </HeroStrip>
  )
}

export default meta
type Story = StoryObj<typeof HeroStrip>

export const Default: Story = {}
