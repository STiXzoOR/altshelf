import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { LISTINGS } from '@altshelf/constants/test-support/catalog'
import { AppIcon } from '@/components/storefront/app-icon'
import { SectionHeader } from '@/components/storefront/section-header'
import { Shelf } from '@/components/storefront/shelf'

/**
 * The strip scrolls natively and snaps. The arrows appear on hover from `lg` and are out of the tab order, because
 * a keyboard reader already scrolls the container itself.
 */
const meta: Meta<typeof Shelf> = {
  title: 'Storefront/Shelf',
  component: Shelf,
  parameters: { layout: 'padded' }
}

const WORDS = { previous: 'Scroll back', next: 'Scroll forward' }

export default meta
type Story = StoryObj<typeof Shelf>

/** The caller sizes its own columns. Here they are 160px on a phone and 208px from `lg`. */
export const Default: Story = {
  render: () => (
    <Shelf label='New and updated' words={WORDS}>
      {[...LISTINGS, ...LISTINGS].map((listing, index) => (
        <div key={`${listing.app.bundleId}-${index}`} className='w-40 shrink-0 snap-start lg:w-52'>
          <AppIcon app={listing.app} className='size-full rounded-2xl' />
          <p className='mt-2 truncate text-sm font-semibold'>{listing.app.name}</p>
          <p className='truncate text-xs text-muted-foreground'>{listing.app.developer}</p>
        </div>
      ))}
    </Shelf>
  )
}

/** How a section actually appears: a header above the strip. */
export const UnderASectionHeader: Story = {
  render: () => (
    <section>
      <SectionHeader title='New and updated' href='/apps' linkLabel='See All' />
      <Shelf label='New and updated' words={WORDS}>
        {LISTINGS.map((listing) => (
          <div key={listing.app.bundleId} className='w-64 shrink-0 snap-start rounded-2xl bg-card p-4'>
            <p className='truncate text-sm font-semibold'>{listing.app.name}</p>
            <p className='truncate text-xs text-muted-foreground'>{listing.app.subtitle ?? listing.app.developer}</p>
          </div>
        ))}
      </Shelf>
    </section>
  )
}
