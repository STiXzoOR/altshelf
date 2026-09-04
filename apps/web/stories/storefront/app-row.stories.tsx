import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { DELTA, DELTA_BETA, LISTINGS, PROVENANCE } from '@altshelf/constants/test-support/catalog'
import { ItemGroup } from '@altshelf/ui/components/item'
import { AppRow } from '@/components/storefront/app-row'

/**
 * The row at all three sizes. Below `lg` it is a grouped-list card, which is what a phone storefront looks like;
 * from `lg` it is a bare lockup in a grid, which is what apps.apple.com looks like. Resize the canvas to see the
 * ground and the padding go.
 */
const meta: Meta<typeof AppRow> = {
  title: 'Storefront/App row',
  component: AppRow,
  parameters: { layout: 'padded' },
  args: { listing: DELTA, label: 'Get', href: '/apps/delta' }
}

export default meta
type Story = StoryObj<typeof AppRow>

export const Default: Story = {}

/** The app's own page, where the row is the header: no link, and the name is the page heading. */
export const AsAPageHeader: Story = {
  render: () => <AppRow listing={DELTA} label='Get' heading morph />
}

/** A source's list. The middle row has no subtitle and the last has no reachable artwork. */
export const AList: Story = {
  render: () => (
    <ItemGroup className='max-w-2xl gap-2'>
      {LISTINGS.map((listing) => (
        // A row is the link, and a link cannot also be a list item — so the list semantics go on a wrapper.
        <div key={listing.app.bundleId} role='listitem'>
          <AppRow listing={listing} label='Get' href={`/apps/${encodeURIComponent(listing.app.bundleId)}`} />
        </div>
      ))}
    </ItemGroup>
  )
}

/** The desktop grid the sidebar layout puts rows into from 1024px: §19.3's lockup grid. */
export const InAGrid: Story = {
  render: () => (
    <div className='grid gap-2 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-6 2xl:grid-cols-4'>
      {[...LISTINGS, DELTA_BETA, PROVENANCE].map((listing) => (
        <AppRow
          key={listing.app.bundleId}
          listing={listing}
          label='Get'
          betaLabel='Beta'
          href={`/apps/${encodeURIComponent(listing.app.bundleId)}`}
        />
      ))}
    </div>
  )
}

/** A pre-release build says so beside its name: AltStore's own feed lists three apps twice with the same name. */
export const ABeta: Story = {
  args: { listing: DELTA_BETA, betaLabel: 'Beta' }
}

/** On a ranked shelf — carried by the most sources — the position sits before the icon, as Top Charts does. */
export const Ranked: Story = {
  render: () => (
    <ItemGroup className='max-w-2xl gap-2'>
      {LISTINGS.map((listing, index) => (
        <div key={listing.app.bundleId} role='listitem'>
          <AppRow
            listing={listing}
            label='Get'
            rank={index + 1}
            href={`/apps/${encodeURIComponent(listing.app.bundleId)}`}
          />
        </div>
      ))}
    </ItemGroup>
  )
}
