import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Ribbon } from '@/components/storefront/ribbon'

/**
 * A snap strip on a phone and a spread row from `lg`, which is what apps.apple.com does with the same information.
 * Every value is `tabular-nums`, so a column of digits does not wobble as the strip scrolls.
 */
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

/** One item is true only of PAL, so the store switch can hide it. */
export const FilteredByStore: Story = {
  args: {
    items: [
      { label: 'Size', value: '184.2 MB' },
      { label: 'Marketplace', value: 'AltStore PAL', stores: ['pal'] },
      { label: 'Sideload', value: 'SideStore', stores: ['sidestore', 'classic'] }
    ]
  }
}
