import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import { ArtImage } from '@/components/storefront/art-image'

/** A picture that covers its box, and leaves the box's own ground when it fails. */
const meta: Meta<typeof ArtImage> = {
  title: 'Storefront/Art image',
  component: ArtImage,
  parameters: { layout: 'padded' },
  args: { src: DELTA.app.screenshots?.[0]?.url ?? '', sizes: '320px', className: 'object-cover' },
  decorators: [
    (Story) => (
      <div className='relative aspect-3/2 w-80 overflow-hidden rounded-xl bg-tint'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof ArtImage>

/** The fixture's address answers nothing, so this is also what a failed picture leaves. */
export const Default: Story = {}
