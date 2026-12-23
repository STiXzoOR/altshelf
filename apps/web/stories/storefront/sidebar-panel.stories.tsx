import { InternetAntenna02Icon, Layers01Icon, News01Icon, Store01Icon, Wrench01Icon } from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, screen, userEvent, within } from 'storybook/test'
import { StorefrontSidebar } from '@/components/storefront/sidebar'
import { SidebarPanel } from '@/components/storefront/sidebar-panel'

/** An iPad's sidebar, 1180 wide: the desktop's own, in a pane of thick glass that comes in from the start edge. */
const meta: Meta<typeof SidebarPanel> = {
  title: 'Storefront/Sidebar panel',
  component: SidebarPanel,
  parameters: { layout: 'fullscreen' },
  args: {
    label: 'Sidebar',
    toggleLabel: 'Show sidebar',
    children: (
      <StorefrontSidebar
        variant='panel'
        homeHref='/'
        name='AltShelf'
        navLabel='Primary'
        items={[
          { href: '/', label: 'Today', icon: News01Icon, current: true },
          { href: '/apps', label: 'Apps', icon: Layers01Icon },
          { href: '/sources', label: 'Sources', icon: InternetAntenna02Icon }
        ]}
        store={{
          label: 'Store',
          connective: 'for',
          options: [
            { value: 'all', label: 'every store', icon: Layers01Icon },
            { value: 'pal', label: 'PAL', icon: Store01Icon }
          ]
        }}
        appearance={{
          label: 'Appearance',
          options: [
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' }
          ]
        }}
        search={{ label: 'Search apps', placeholder: 'Search', action: '/apps', path: '/apps' }}
        categories={{
          label: 'Categories',
          items: [{ href: '/categories/utilities', label: 'Utilities', icon: Wrench01Icon }]
        }}
      />
    )
  },
  decorators: [
    (Story) => (
      <div className='h-dvh bg-linear-to-br from-amber-300 via-rose-500 to-indigo-950 p-6'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof SidebarPanel>

export const Closed: Story = {}

export const Open: Story = {
  play: async (context) => {
    await userEvent.click(within(context.canvasElement).getByRole('button', { name: 'Show sidebar' }))
    await expect(await screen.findByRole('dialog', { name: 'Sidebar' })).toBeVisible()
  }
}
