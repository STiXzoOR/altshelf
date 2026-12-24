import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { NotForYourStore } from '@/components/storefront/not-for-your-store'

/** On a header, where Get would be. */
const meta: Meta<typeof NotForYourStore> = {
  title: 'Storefront/Not for your store',
  component: NotForYourStore,
  args: {
    line: 'Not available on SideStore',
    stores: [{ id: 'pal', name: 'AltStore PAL', switchLabel: 'Switch to AltStore PAL' }]
  },
  decorators: [
    (Story) => (
      <div className='bg-[oklch(0.35_0.15_290)] p-6 text-white'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof NotForYourStore>

export const OneCan: Story = {}

export const SeveralCan: Story = {
  args: {
    line: 'Not available on AltStore PAL',
    stores: [
      { id: 'classic', name: 'AltStore Classic', switchLabel: 'Switch to AltStore Classic' },
      { id: 'sidestore', name: 'SideStore', switchLabel: 'Switch to SideStore' },
      { id: 'feather', name: 'Feather', switchLabel: 'Switch to Feather' },
      { id: 'livecontainer', name: 'LiveContainer', switchLabel: 'Switch to LiveContainer' }
    ]
  }
}

/** The feed names no kind that a store installs. */
export const NoneCan: Story = {
  args: {
    line: 'AltShelf can’t tell which store installs this app',
    stores: [],
    source: { href: '/sources/stix', label: 'See its source' }
  }
}
