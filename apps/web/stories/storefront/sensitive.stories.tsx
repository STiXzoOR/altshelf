import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Sensitive } from '@/components/storefront/sensitive'

/**
 * The blur comes from `html[data-nsfw]`, which the boot script sets before first paint — so the decorator here
 * sets it too, because without it there is nothing to see.
 */
const meta: Meta<typeof Sensitive> = {
  title: 'Storefront/Sensitive',
  component: Sensitive,
  args: { revealLabel: 'Show artwork' },
  decorators: [
    (Story) => {
      document.documentElement.dataset.nsfw = 'blur'
      return (
        <div className='w-64'>
          <Story />
        </div>
      )
    }
  ]
}

export default meta
type Story = StoryObj<typeof Sensitive>

export const Default: Story = {
  render: (args) => (
    <Sensitive {...args}>
      <div className='grid aspect-3/4 place-items-center rounded-2xl bg-linear-to-br from-fuchsia-500 to-amber-400 text-white'>
        Artwork
      </div>
    </Sensitive>
  )
}
