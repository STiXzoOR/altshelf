import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { ShareButton } from '@/components/storefront/share-button'

/**
 * Share, in the two tones it renders in: the outline in the tint's foreground on a hero, outline on the page. The word is hidden below
 * `lg` and the icon carries the control; switch the viewport to see it appear.
 */
const meta: Meta<typeof ShareButton> = {
  title: 'Storefront/Share button',
  component: ShareButton,
  parameters: { layout: 'padded' },
  args: {
    url: 'https://altshelf.app/apps/com.rileytestut.Delta',
    title: 'Delta',
    label: 'Share',
    copiedLabel: 'Link copied'
  }
}

export default meta
type Story = StoryObj<typeof ShareButton>

/** On the page, beside other controls. */
export const Outline: Story = {}

/** On a hero, over a tinted ground. */
export const OnATint: Story = {
  args: { tone: 'tint' },
  decorators: [
    (Story) => (
      <div className='rounded-3xl bg-tint p-6 text-tint-foreground'>
        <Story />
      </div>
    )
  ]
}
