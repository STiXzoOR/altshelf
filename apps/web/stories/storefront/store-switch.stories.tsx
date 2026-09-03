import { Download01Icon, Layers01Icon, Package01Icon, Store01Icon } from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { StoreSwitch } from '@/components/storefront/store-switch'

/**
 * It writes the preference and `html[data-store]`, and nothing else. Rows hide themselves in CSS from that
 * attribute, so filtering two hundred rows costs no work per row.
 */
const meta: Meta<typeof StoreSwitch> = {
  title: 'Storefront/Store switch',
  component: StoreSwitch,
  parameters: { layout: 'padded' },
  args: {
    label: 'Store',
    options: [
      { value: 'all', label: 'All', icon: Layers01Icon },
      { value: 'pal', label: 'PAL', icon: Store01Icon },
      { value: 'classic', label: 'Classic', icon: Package01Icon },
      { value: 'sidestore', label: 'SideStore', icon: Download01Icon }
    ]
  }
}

export default meta
type Story = StoryObj<typeof StoreSwitch>

export const Default: Story = {}

export const InTheSidebar: Story = {
  args: {
    variant: 'rows',
    options: [
      { value: 'all', label: 'All stores', icon: Layers01Icon },
      { value: 'pal', label: 'AltStore PAL', icon: Store01Icon },
      { value: 'classic', label: 'AltStore Classic', icon: Package01Icon },
      { value: 'sidestore', label: 'SideStore', icon: Download01Icon }
    ]
  },
  decorators: [
    (Story) => (
      <div className='max-w-52'>
        <Story />
      </div>
    )
  ]
}
