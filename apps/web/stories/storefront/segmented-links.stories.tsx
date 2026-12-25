import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { SegmentedLinks } from '@/components/storefront/segmented-links'

/** The segmented control over a list, where each order is a page of its own. */
const meta: Meta<typeof SegmentedLinks> = {
  title: 'Storefront/SegmentedLinks',
  component: SegmentedLinks,
  parameters: { layout: 'padded' }
}

export default meta
type Story = StoryObj<typeof SegmentedLinks>

export const Default: Story = {
  render: () => (
    <div className='max-w-sm'>
      <SegmentedLinks
        label='Sort'
        value='sources'
        options={[
          { value: 'sources', label: 'Most sources', href: '/categories/utilities' },
          { value: 'recent', label: 'Recently updated', href: '/categories/utilities/recent' },
          { value: 'name', label: 'A–Z', href: '/categories/utilities/name' }
        ]}
      />
    </div>
  )
}
