import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { SourceUrlChip } from '@/components/storefront/source-url-chip'

/**
 * The address in full, because it is the string a person pastes into their client — showing anything shorter
 * would be showing them something they cannot use.
 */
const meta: Meta<typeof SourceUrlChip> = {
  title: 'Storefront/Source URL chip',
  component: SourceUrlChip,
  parameters: { layout: 'padded' },
  args: {
    label: 'PAL',
    url: 'https://example.invalid/altsource/source.pal.json',
    copyLabel: 'Copy PAL source URL',
    copiedLabel: 'Copied'
  },
  decorators: [
    (Story) => (
      <div className='max-w-md'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof SourceUrlChip>

export const Default: Story = {}

/** A long address truncates rather than wrapping, so the row keeps its height in a list of feeds. */
export const ALongAddress: Story = {
  args: { label: 'Classic', url: 'https://example.invalid/a/rather/long/path/to/a/source/document/source.json' }
}
