import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { ThemeToggle } from '@/components/storefront/theme-toggle'

/** next-themes owns the class on the document and the stored value; this only reports the choice. */
const meta: Meta<typeof ThemeToggle> = {
  title: 'Storefront/Theme toggle',
  component: ThemeToggle,
  parameters: { layout: 'padded' },
  args: {
    label: 'Appearance',
    options: [
      { value: 'system', label: 'System' },
      { value: 'light', label: 'Light' },
      { value: 'dark', label: 'Dark' }
    ]
  },
  decorators: [
    (Story) => (
      <div className='max-w-xs'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof ThemeToggle>

export const Default: Story = {}
