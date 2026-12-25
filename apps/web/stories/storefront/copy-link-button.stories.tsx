import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CopyLinkButton } from '@/components/storefront/copy-link-button'

/** On a header, over a publisher's colour. */
const meta: Meta<typeof CopyLinkButton> = {
  title: 'Storefront/Copy link button',
  component: CopyLinkButton,
  parameters: { layout: 'padded' },
  args: {
    url: 'https://altshelf.app/apps/com.rileytestut.Delta',
    label: 'Copy link',
    copiedLabel: 'Link copied'
  },
  decorators: [
    (Story) => (
      <div className='rounded-3xl bg-tint p-6 text-tint-foreground'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof CopyLinkButton>

export const Default: Story = {}
