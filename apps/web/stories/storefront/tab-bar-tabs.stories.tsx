import { GameController03Icon, InternetAntenna02Icon, Layers01Icon, News01Icon } from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { fireEvent, within } from 'storybook/test'
import { TabBarTabs } from '@/components/storefront/tab-bar-tabs'

/** The bar's destinations: at rest, and with a finger on one whose page has not come. */
const meta: Meta<typeof TabBarTabs> = {
  title: 'Storefront/Tab bar tabs',
  component: TabBarTabs,
  args: {
    placement: 'bottom',
    tabs: [
      { href: '/', label: 'Today', icon: News01Icon, current: true },
      { href: '/apps', label: 'Apps', icon: Layers01Icon, current: false },
      { href: '/games', label: 'Games', icon: GameController03Icon, current: false },
      { href: '/sources', label: 'Sources', icon: InternetAntenna02Icon, current: false }
    ],
    search: { href: '/search', label: 'Search', current: false }
  },
  decorators: [
    (Story) => (
      <div className='flex w-90 items-center gap-2.5'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof TabBarTabs>

export const AtRest: Story = {}

export const Touched: Story = {
  play: async (context) => {
    await fireEvent.pointerDown(within(context.canvasElement).getByRole('link', { name: 'Apps' }), { button: 0 })
  }
}
