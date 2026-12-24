import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { LeftOutLine } from '@/components/storefront/left-out-line'

/** Under a source's apps, when the reader's store leaves some of them out. */
const meta: Meta<typeof LeftOutLine> = {
  title: 'Storefront/Left-out line',
  component: LeftOutLine,
  parameters: { layout: 'padded' },
  args: {
    line: 'AltShelf can’t tell which store installs 851 more',
    stores: [{ id: 'all', name: 'Every store', switchLabel: 'Show every store' }]
  }
}

export default meta
type Story = StoryObj<typeof LeftOutLine>

export const NobodyKnows: Story = {}

export const Both: Story = {
  args: {
    line: '36 more are for other stores, and AltShelf can’t tell which store installs 2 others',
    stores: [
      { id: 'classic', name: 'AltStore Classic', switchLabel: 'Switch to AltStore Classic' },
      { id: 'sidestore', name: 'SideStore', switchLabel: 'Switch to SideStore' },
      { id: 'all', name: 'Every store', switchLabel: 'Show every store' }
    ]
  }
}
