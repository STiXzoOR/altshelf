import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import type { Listing } from '@altshelf/constants/catalog'
import { CLIP, DELTA, LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import { Ambient } from '@/components/storefront/ambient'
import { EditorialCard } from '@/components/storefront/editorial-card'
import { GetButton } from '@/components/storefront/get-flow'
import { tintStyle } from '@/lib/tint'
import { appTarget } from '@/modules/storefront/get-links'

const washOf = (listing: Listing) => ({ art: listing.app.iconUrl, tint: tintStyle(listing.app.tint) })

/**
 * The page wash and the strip it follows. The wash measures against the chrome's root, which the decorator stands in
 * for, with a pane of glass where the desktop's sidebar floats: the colour runs under it.
 */
const meta: Meta<typeof Ambient> = {
  title: 'Storefront/Ambient',
  component: Ambient,
  parameters: { layout: 'fullscreen' },
  args: {
    washes: [washOf(DELTA), washOf(CLIP)],
    label: 'Featured',
    words: { previous: 'Scroll back', next: 'Scroll forward' },
    dots: { label: 'Pages', pages: ['Page 1', 'Page 2'] }
  },
  decorators: [
    (Story) => (
      <div className='relative isolate flex min-h-svh'>
        <aside className='sticky top-3 m-3 hidden h-[calc(100svh-24px)] w-59 shrink-0 rounded-3xl material-glass desktop:block' />
        <main className='min-w-0 flex-1 px-(--gutter) pt-16 pb-10'>
          <h1 className='mb-4 text-large-title font-bold'>Apps</h1>
          <Story />
        </main>
      </div>
    )
  ],
  render: (args) => (
    <Ambient {...args}>
      {[DELTA, CLIP].map((listing, index) => (
        <div key={listing.app.bundleId}>
          <EditorialCard
            variant='expanded'
            listing={listing}
            priority={index === 0}
            level={2}
            eyebrow='Featured'
            action={<GetButton target={appTarget(listing)} label='Get' tone='clear' />}
            labelWords={LABEL_WORDS}
            href={`/apps/${encodeURIComponent(listing.app.bundleId)}`}
          />
        </div>
      ))}
    </Ambient>
  )
}

export default meta
type Story = StoryObj<typeof Ambient>

export const Default: Story = {}

/** The first card's artwork is mature, so the page has no wash until the strip is on the second. */
export const NothingToPaintFirst: Story = { args: { washes: [undefined, washOf(CLIP)] } }
