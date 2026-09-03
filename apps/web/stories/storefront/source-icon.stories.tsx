import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { FRINGE, STIX } from '@altshelf/constants/test-support/catalog'
import { SourceIcon } from '@/components/storefront/source-icon'

/** Round, where an app's icon is a squircle: the shape is what tells a publisher from an app at a glance. */
const meta: Meta<typeof SourceIcon> = {
  title: 'Storefront/Source icon',
  component: SourceIcon,
  args: { source: STIX },
  decorators: [
    (Story) => (
      <div className='size-12'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof SourceIcon>

export const Default: Story = {}

/** No artwork published, so the initial carries it. */
export const WithoutArtwork: Story = { args: { source: FRINGE } }
