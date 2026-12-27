import {
  ComputerIcon,
  ContainerIcon,
  FeatherIcon,
  Layers01Icon,
  SmartPhone01Icon,
  Store01Icon
} from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Wordmark } from '@altshelf/ui/brand/wordmark'
import { StoreMenu } from '@/components/storefront/store-menu'

/**
 * The sidebar lockup's menu: `apps.apple.com`'s "App Store for iPhone ⌄" with the store filter behind it. The
 * trigger reads the connective and the current store; the menu is every store and the five of them, with the current one checked.
 */
const meta: Meta<typeof StoreMenu> = {
  title: 'Storefront/StoreMenu',
  component: StoreMenu,
  parameters: { layout: 'centered' },
  args: {
    label: 'Store',
    connective: 'for',
    failed: 'Couldn’t load this. Check your connection.',
    options: [
      { value: 'all', label: 'Every store', inPhrase: 'every store', icon: Layers01Icon },
      { value: 'pal', label: 'AltStore PAL', icon: Store01Icon },
      { value: 'classic', label: 'AltStore Classic', icon: ComputerIcon },
      { value: 'sidestore', label: 'SideStore', icon: SmartPhone01Icon },
      { value: 'feather', label: 'Feather', icon: FeatherIcon },
      { value: 'livecontainer', label: 'LiveContainer', icon: ContainerIcon }
    ]
  },
  decorators: [
    (Story) => (
      <div className='flex items-baseline gap-1.5 p-6'>
        <Wordmark className='h-3.75' />
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof StoreMenu>

export const Default: Story = {}

/** Without the connective: the store alone, for a place that already said whose it is. */
export const Bare: Story = { args: { connective: undefined } }
