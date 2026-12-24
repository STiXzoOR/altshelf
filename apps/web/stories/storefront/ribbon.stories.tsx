import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Ribbon } from '@/components/storefront/ribbon'

/** One swipe wide on a phone, and one row of equal columns on an iPad and a desktop. */
const meta: Meta<typeof Ribbon> = {
  title: 'Storefront/Ribbon',
  component: Ribbon,
  parameters: { layout: 'padded' },
  args: {
    items: [
      { label: 'Size', value: '184.2 MB' },
      { label: 'Age', value: '4+', sub: 'Years Old' },
      { label: 'Category', value: 'Games', href: '/apps?category=games' },
      { label: 'Version', value: '1.7.1' },
      { label: 'Developer', value: 'Riley Testut' }
    ]
  }
}

export default meta
type Story = StoryObj<typeof Ribbon>

export const Default: Story = {}

/** With a line under every figure, and a name too long for its column. */
export const WithALineUnderEach: Story = {
  args: {
    label: 'At a glance',
    items: [
      { label: 'Source', value: 'A source with a very long name indeed', sub: 'Community' },
      { label: 'Version', value: '1.7.1', sub: '1 September 2026' },
      { label: 'Size', value: '184', sub: 'MB' },
      { label: 'Requires', value: 'iOS 17.4', sub: 'or later' },
      { label: 'Category', value: 'Games', sub: 'Emulator', href: '/categories/games' }
    ]
  }
}
