import {
  GameController03Icon,
  InternetAntenna02Icon,
  Layers01Icon,
  News01Icon,
  SidebarLeftIcon
} from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Icon } from '@altshelf/ui/components/icon'
import { TabBar } from '@/components/storefront/tab-bar'

/**
 * The floating tab bar, over a page that is dark at one end and light at the other: what its words have to read on. At
 * the foot of an iPhone, 390 wide, and across the top of an iPad, 1180 wide.
 */
const meta: Meta<typeof TabBar> = {
  title: 'Storefront/Tab bar',
  component: TabBar,
  parameters: { layout: 'fullscreen' },
  args: {
    placement: 'bottom',
    label: 'Tabs',
    tabs: [
      { href: '/', label: 'Today', icon: News01Icon, current: true },
      { href: '/apps', label: 'Apps', icon: Layers01Icon, current: false },
      { href: '/categories/games', label: 'Games', icon: GameController03Icon, current: false },
      { href: '/sources', label: 'Sources', icon: InternetAntenna02Icon, current: false }
    ],
    search: { href: '/apps', label: 'Search', current: false }
  },
  decorators: [
    (Story) => (
      // A transform makes this box, and not the screen, what the bar is fixed to.
      <div className='relative h-60 max-w-97.5 translate-x-0 bg-linear-to-r from-black to-white'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof TabBar>

export const Bottom: Story = {}

export const BottomOnSearch: Story = {
  args: {
    tabs: (meta.args?.tabs ?? []).map((tab) => ({ ...tab, current: false })),
    search: { href: '/apps', label: 'Search', current: true }
  }
}

export const Top: Story = {
  args: {
    placement: 'top',
    sidebarToggle: (
      <button
        type='button'
        aria-label='Show sidebar'
        className='flex size-12 items-center justify-center rounded-full text-foreground material-bar'
      >
        <Icon icon={SidebarLeftIcon} />
      </button>
    )
  },
  decorators: [
    (Story) => (
      <div className='relative h-60 max-w-295 translate-x-0 bg-linear-to-r from-black to-white'>
        <Story />
      </div>
    )
  ]
}

export const TopOnSearch: Story = {
  ...Top,
  args: {
    ...Top.args,
    tabs: (meta.args?.tabs ?? []).map((tab) => ({ ...tab, current: false })),
    search: { href: '/apps', label: 'Search', current: true }
  }
}
