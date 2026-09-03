import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CARRIERS } from '@altshelf/constants/test-support/catalog'
import { AvailableFrom } from '@/components/storefront/available-from'

/**
 * Each row has its own install destination. The same app from two sources is two different downloads, so one
 * button for the app would have to choose — and choosing silently is how somebody installs a build they did not
 * pick.
 */
const meta: Meta<typeof AvailableFrom> = {
  title: 'Storefront/Available from',
  component: AvailableFrom,
  parameters: { layout: 'padded' },
  args: {
    carriers: CARRIERS,
    heading: 'Available from',
    installLabel: 'Get',
    canonicalLabel: 'Recommended',
    healthLabels: { healthy: 'Updating normally', degraded: 'Last update failed', unreachable: 'Feed unreachable' }
  },
  decorators: [
    (Story) => (
      <div className='max-w-xl'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof AvailableFrom>

export const Default: Story = {}

/** One source carries it, which is the ordinary case. */
export const OneSource: Story = { args: { carriers: CARRIERS.slice(0, 1) } }
