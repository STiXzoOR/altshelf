import {
  GameController01Icon,
  Home01Icon,
  Layers01Icon,
  News01Icon,
  Search01Icon,
  Store01Icon,
  Wrench01Icon
} from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { StorefrontSidebar } from '@/components/storefront/sidebar'

/**
 * `apps.apple.com`'s navigation, from `sm`, and never collapsible: a storefront sidebar is always there, so there
 * is no trigger and no state to remember. Below `sm` it renders nothing and the phone's bars take over.
 */
const meta: Meta<typeof StorefrontSidebar> = {
  title: 'Storefront/Sidebar',
  component: StorefrontSidebar,
  parameters: { layout: 'fullscreen' },
  args: {
    homeHref: '/',
    name: 'AltShelf',
    navLabel: 'Primary',
    items: [
      { href: '/', label: 'Home', icon: Home01Icon, current: true },
      { href: '/apps', label: 'Apps', icon: Search01Icon, badge: '42' },
      { href: '/news', label: 'News', icon: News01Icon }
    ],
    store: {
      label: 'Store',
      connective: 'for',
      options: [
        { value: 'all', label: 'every store', icon: Layers01Icon },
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
    search: { label: 'Search apps', placeholder: 'Search', action: '/apps', path: '/apps' },
    categories: {
      label: 'Categories',
      items: [
        { href: '/apps?category=games', label: 'Games', icon: GameController01Icon },
        { href: '/apps?category=utilities', label: 'Utilities', icon: Wrench01Icon }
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

/** A storefront's sidebar: the source's lockup, its sections, the search into its own apps, no categories. */
export const ForASource: Story = { args: { categories: undefined } }
