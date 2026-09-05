import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { MenuBar } from '@/components/storefront/menu-bar'

/**
 * Phone only — from `sm` the sidebar stands beside the page and the bar is not rendered. `apps.apple.com`'s 44px
 * bar: the hamburger 12px in, the wordmark centred, the drawer behind the hamburger.
 */
const meta: Meta<typeof MenuBar> = {
  title: 'Storefront/Menu bar',
  component: MenuBar,
  parameters: { layout: 'fullscreen', viewport: { defaultViewport: 'phone' } },
  args: {
    menuLabel: 'Menu',
    homeHref: '/',
    name: 'AltShelf',
    drawer: (
      <nav aria-label='Sections' className='p-6'>
        Today · Apps · Sources · News
      </nav>
    )
  },
  decorators: [
    (Story) => (
      <div className='h-40 bg-background'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof MenuBar>

export const Default: Story = {}
