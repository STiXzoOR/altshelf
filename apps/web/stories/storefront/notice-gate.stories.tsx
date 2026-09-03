import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { NoticeGate } from '@/components/storefront/notice-gate'

/**
 * Nothing renders until the stored dismissals have been read, which costs one frame and avoids the opposite
 * failure: a notice somebody dismissed last week flashing on every page load.
 */
const meta: Meta<typeof NoticeGate> = {
  title: 'Storefront/Notice gate',
  component: NoticeGate,
  parameters: { layout: 'padded' },
  args: { notice: 'nsfw', dismissLabel: 'Dismiss' },
  decorators: [
    (Story) => {
      localStorage.removeItem('notices')
      return (
        <div className='max-w-xl'>
          <Story />
        </div>
      )
    }
  ]
}

export default meta
type Story = StoryObj<typeof NoticeGate>

export const Default: Story = {
  render: (args) => (
    <NoticeGate {...args}>
      <p>
        This source is labelled as carrying adult content. Nothing here is hosted by AltShelf, and every download goes
        to the publisher.
      </p>
    </NoticeGate>
  )
}
