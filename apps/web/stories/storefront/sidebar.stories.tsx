import {
  Camera01Icon,
  ClapperboardIcon,
  GameController03Icon,
  InternetAntenna02Icon,
  Layers01Icon,
  News01Icon,
  Store01Icon,
  Wrench01Icon
} from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { StorefrontSidebar } from '@/components/storefront/sidebar'

/**
 * The desktop's sidebar: a floating pane of glass beside the page, with the page's wash running under it. The wash here
 * goes from one bright colour to another, because every word on the glass has to read over both.
 */
const meta: Meta<typeof StorefrontSidebar> = {
  title: 'Storefront/Sidebar',
  component: StorefrontSidebar,
  // A rail is a desktop's alone, and a desktop is 1000px wide with a mouse.
  parameters: { layout: 'fullscreen' },
  args: {
    homeHref: '/',
    name: 'AltShelf',
    navLabel: 'Primary',
    items: [
      { href: '/', label: 'Today', icon: News01Icon, current: true },
      { href: '/apps', label: 'Apps', icon: Layers01Icon },
      { href: '/categories/games', label: 'Games', icon: GameController03Icon },
      { href: '/sources', label: 'Sources', icon: InternetAntenna02Icon }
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
        { href: '/categories/utilities', label: 'Utilities', icon: Wrench01Icon },
        { href: '/categories/entertainment', label: 'Entertainment', icon: ClapperboardIcon },
        { href: '/categories/photo-video', label: 'Photo & Video', icon: Camera01Icon }
      ]
    },
    linkHref: 'https://example.invalid',
    linkLabel: 'GitHub',
    children: <div className='flex-1 p-6 text-sm text-muted-foreground'>The page beside it.</div>
  },
  decorators: [
    (Story) => (
      <div className='relative isolate'>
        <div className='absolute inset-0 -z-10 bg-linear-to-br from-amber-300 via-rose-500 to-indigo-950' />
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof StorefrontSidebar>

export const Default: Story = {}

/** Inside a source: its own pages are a group named for it, over the categories. */
export const InsideASource: Story = {
  args: {
    sections: {
      label: 'STiX Apps',
      items: [
        { href: '/sources/stix', label: 'Home', icon: Store01Icon, current: true },
        { href: '/sources/stix/apps', label: 'Apps', icon: Layers01Icon, badge: '42' },
        { href: '/sources/stix/news', label: 'News', icon: News01Icon }
      ]
    }
  }
}
