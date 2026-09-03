import { Home01Icon, Layers01Icon, News01Icon, Search01Icon, Store01Icon } from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { StorefrontSidebar } from '@/components/storefront/sidebar'

/**
 * Desktop only, and never collapsible: a storefront sidebar is always there, so there is no trigger and no state
 * to remember. Below `lg` it renders nothing and the tab bar takes over.
 */
const meta: Meta<typeof StorefrontSidebar> = {
  title: 'Storefront/Sidebar',
  component: StorefrontSidebar,
  parameters: { layout: 'fullscreen' },
  args: {
    homeHref: '/',
    name: 'STiX Apps',
    navLabel: 'Primary',
    items: [
      { href: '/', label: 'Home', icon: Home01Icon, current: true },
      { href: '/apps', label: 'Apps', icon: Search01Icon, badge: '42' },
      { href: '/news', label: 'News', icon: News01Icon }
    ],
    store: {
      label: 'Store',
      options: [
        { value: 'all', label: 'All stores', icon: Layers01Icon },
        { value: 'pal', label: 'AltStore PAL', icon: Store01Icon }
      ]
    },
    appearance: {
      label: 'Appearance',
      options: [
        { value: 'system', label: 'System' },
        { value: 'light', label: 'Light' },
        { value: 'dark', label: 'Dark' }
      ]
    },
    linkHref: 'https://example.invalid',
    linkLabel: 'GitHub',
    children: <div className='flex-1 p-6 text-sm text-muted-foreground'>The page beside it.</div>
  },
  decorators: [
    (Story) => (
      <div className='flex h-dvh'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof StorefrontSidebar>

export const Default: Story = {}
