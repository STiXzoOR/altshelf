import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { DELTA, MANY } from '@altshelf/constants/test-support/catalog'
import { AppIcon } from '@/components/storefront/app-icon'
import { ChartCard } from '@/components/storefront/chart-card'

/**
 * The Top Charts card. A grid of two on a phone, three on a tablet, four and then five on a desktop (§19.3) —
 * switch the viewport. The card is the link and View is its own words.
 */
const meta: Meta<typeof ChartCard> = {
  title: 'Storefront/Chart card',
  component: ChartCard,
  parameters: { layout: 'padded' },
  args: {
    href: '/apps/com.rileytestut.Delta',
    icon: <AppIcon app={DELTA.app} size='chart' />,
    name: DELTA.app.name,
    line: DELTA.app.subtitle,
    actionLabel: 'View'
  }
}

export default meta
type Story = StoryObj<typeof ChartCard>

export const Default: Story = {
  decorators: [
    (Story) => (
      <div className='w-48'>
        <Story />
      </div>
    )
  ]
}

export const Ranked: Story = {
  args: { rank: 3 },
  decorators: [
    (Story) => (
      <div className='w-48'>
        <Story />
      </div>
    )
  ]
}

/** The grid the directory and a top shelf put cards into, numbered. */
export const AGrid: Story = {
  render: () => (
    <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6 xl:grid-cols-5'>
      {MANY.slice(0, 10).map((listing, index) => (
        <ChartCard
          key={listing.app.bundleId}
          href={`/apps/${encodeURIComponent(listing.app.bundleId)}`}
          icon={<AppIcon app={listing.app} size='chart' />}
          name={listing.app.name}
          line={listing.app.subtitle ?? listing.app.developer}
          actionLabel='View'
          rank={index + 1}
        />
      ))}
    </div>
  )
}
