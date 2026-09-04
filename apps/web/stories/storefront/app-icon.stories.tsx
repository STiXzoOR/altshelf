import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CLIP, DELTA, DOLPHIN } from '@altshelf/constants/test-support/catalog'
import { AppIcon } from '@/components/storefront/app-icon'

/**
 * The tile is always underneath and the artwork is painted over it, so there is no loading state to design — a
 * slow icon shows the initial and then the artwork, and a broken one shows the initial.
 */
const meta: Meta<typeof AppIcon> = {
  title: 'Storefront/App icon',
  component: AppIcon,
  args: { app: DELTA.app }
}

export default meta
type Story = StoryObj<typeof AppIcon>

export const Default: Story = {}

/** The artwork is unreachable, so no request is made and the tile is all there is. */
export const HealthCheckFailed: Story = { args: { app: DOLPHIN.app } }

/** Every case beside each other, at the row's size. */
export const Cases: Story = {
  render: () => (
    <div className='flex items-end gap-6'>
      {[DELTA, CLIP, DOLPHIN].map((listing) => (
        <div key={listing.app.bundleId} className='flex flex-col items-center gap-2'>
          <AppIcon app={listing.app} />
          <span className='text-xs text-muted-foreground'>{listing.app.name}</span>
        </div>
      ))}
    </div>
  )
}

/** The four sizes §19.3 measures, every one at the iOS mask ratio: the corner scales with the tile. */
export const Sizes: Story = {
  render: () => (
    <div className='flex items-end gap-6'>
      {(['card', 'row', 'tile', 'hero'] as const).map((size) => (
        <div key={size} className='flex flex-col items-center gap-2'>
          <AppIcon app={DELTA.app} size={size} />
          <span className='text-xs text-muted-foreground'>{size}</span>
        </div>
      ))}
    </div>
  )
}
