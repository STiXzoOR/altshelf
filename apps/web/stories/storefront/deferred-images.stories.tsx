import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { DeferredImage } from '@/components/storefront/deferred-image'
import { DeferredImages } from '@/components/storefront/deferred-images'

/**
 * The one observer behind every deferred image on a page. It renders nothing; the story mounts it beside a row
 * of tiles so the tiles load as they come into view.
 */
const meta: Meta<typeof DeferredImages> = {
  title: 'Storefront/Deferred images',
  component: DeferredImages,
  parameters: { layout: 'padded' },
  render: () => (
    <>
      <DeferredImages />
      <div className='flex gap-3'>
        {[0, 1, 2].map((tile) => (
          <span key={tile} className='relative block size-16 overflow-hidden rounded-icon bg-muted'>
            <DeferredImage
              src={`https://raw.githubusercontent.com/example/altsource/main/icon-${tile}.png`}
              alt=''
              className='absolute inset-0 size-full object-cover'
            />
          </span>
        ))}
      </div>
    </>
  )
}

export default meta
type Story = StoryObj<typeof DeferredImages>

export const Default: Story = {}
