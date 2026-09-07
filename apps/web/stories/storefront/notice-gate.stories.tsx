import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { NoticeGate } from '@/components/storefront/notice-gate'

/**
 * One quiet line under the ribbon (spec §9): the glyph, one sentence in the callout role, and Got it. It covers every
 * label class the page carries and records them all when dismissed.
 */
const meta: Meta<typeof NoticeGate> = {
  title: 'Storefront/Notice gate',
  component: NoticeGate,
  parameters: { layout: 'padded' },
  args: { notices: ['unverified', 'nsfw', 'tweaked'], dismissLabel: 'Got it' },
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
      Nobody has reviewed who publishes this source, and a reviewer labelled it Sensitive and Tweaked.
    </NoticeGate>
  )
}

/** A label alone, for an app whose sources a reviewer flagged. */
export const ALabelAlone: Story = {
  args: { notices: ['tweaked'] },
  render: (args) => <NoticeGate {...args}>A reviewer labelled the sources carrying this app Tweaked.</NoticeGate>
}
