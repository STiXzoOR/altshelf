import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { DeferredImage } from '@/components/storefront/deferred-image'
import { DeferredImages } from '@/components/storefront/deferred-images'

/**
 * An image that loads only once it is near the viewport. The app icon uses it for artwork from a host the
 * optimiser cannot reach, so a long list of raw feed icons costs what is on screen rather than the whole page.
 */
const meta: Meta<typeof DeferredImage> = {
  title: 'Storefront/Deferred image',
  component: DeferredImage,
  parameters: { layout: 'padded' },
  args: { src: 'https://raw.githubusercontent.com/example/altsource/main/icon.png', alt: '' },
  render: (args) => (
    <>
      <DeferredImages />
      <span className='relative block size-16 overflow-hidden rounded-icon bg-muted'>
        <DeferredImage {...args} className='absolute inset-0 size-full object-cover' />
      </span>
    </>
  )
}

export default meta
type Story = StoryObj<typeof DeferredImage>

export const Default: Story = {}
