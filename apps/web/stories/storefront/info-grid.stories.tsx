import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { InfoGrid } from '@/components/storefront/info-grid'

/**
 * The Information section. An inset grouped list on a phone — iOS's own shape — and `apps.apple.com`'s two- and
 * three-column grid from `lg`. Switch the viewport to see it change.
 */
const meta: Meta<typeof InfoGrid> = {
  title: 'Storefront/Info grid',
  component: InfoGrid,
  parameters: { layout: 'padded' },
  args: {
    entries: [
      { term: 'Developer', value: 'Riley Testut' },
      { term: 'Size', value: '196 MB', numeric: true },
      { term: 'Category', value: 'Games', href: '/apps?category=games' },
      { term: 'Compatibility', value: 'Requires iOS 14.0 or later.' },
      { term: 'Version', value: '1.7.1 · 8 April 2025', numeric: true },
      { term: 'Available on', value: 'AltStore Classic, SideStore' },
      { term: 'Recommended source', value: 'AltStore', href: '/sources/altstore-apps' }
    ]
  }
}

export default meta
type Story = StoryObj<typeof InfoGrid>

export const Default: Story = {}
