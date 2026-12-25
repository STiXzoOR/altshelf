import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { TabSelection } from '@/components/storefront/tab-selection'

/** The fill behind the current tab. It fills the tab around it, and goes to the next one as the page changes. */
const meta: Meta<typeof TabSelection> = {
  title: 'Storefront/Tab selection',
  component: TabSelection,
  args: { placement: 'top', tab: '/apps' },
  decorators: [
    (Story) => (
      <div className='relative isolate flex h-10 w-24 items-center justify-center rounded-full'>
        <Story />
        Apps
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof TabSelection>

export const Default: Story = {}
