import {
  GameController03Icon,
  InternetAntenna02Icon,
  Layers01Icon,
  News01Icon,
  Store01Icon,
  Wrench01Icon
} from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, screen, userEvent, waitFor, within } from 'storybook/test'
import { LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import { SidebarSettingsRow, StorefrontSidebar } from '@/components/storefront/sidebar'

/**
 * The suggestions under the sidebar's field at 1440, over the page beside it: a pane of thick glass wider than the
 * field. The page here is bright on one side and dark on the other, because every word on the pane reads over both. There
 * is no catalogue to ask in a story, so these are the suggestions that need none.
 */
const meta: Meta<typeof StorefrontSidebar> = {
  title: 'Storefront/Search suggestions',
  component: StorefrontSidebar,
  parameters: { layout: 'fullscreen' },
  beforeEach: () => {
    localStorage.setItem('recent-searches', JSON.stringify('emulator\nutm\nmanga'))
    return () => localStorage.removeItem('recent-searches')
  },
  args: {
    homeHref: '/',
    name: 'AltShelf',
    navLabel: 'Primary',
    items: [
      { href: '/', label: 'Today', icon: News01Icon, current: true },
      { href: '/apps', label: 'Apps', icon: Layers01Icon },
      { href: '/sources', label: 'Sources', icon: InternetAntenna02Icon }
    ],
    store: {
      label: 'Store',
      connective: 'for',
      failed: 'Couldn’t load this. Check your connection.',
      options: [
        { value: 'all', label: 'Every store', inPhrase: 'every store', icon: Layers01Icon },
        { value: 'pal', label: 'PAL', icon: Store01Icon }
      ]
    },
    settings: <SidebarSettingsRow label='Settings' />,
    search: {
      label: 'Search apps',
      placeholder: 'Search',
      action: '/apps',
      path: '/apps',
      remembers: true,
      suggestions: {
        words: {
          label: 'Suggestions',
          recent: 'Recent',
          category: 'Categories',
          topHits: 'Top hits',
          sources: 'Sources',
          closest: 'Closest matches',
          nothing: (query) => `Nothing for “${query}”`,
          unreachable: 'The search couldn’t be reached',
          offline: 'You’re offline',
          retry: 'Try again',
          labels: LABEL_WORDS,
          count: (count) => `${count} suggestions`
        },
        categories: [
          { href: '/games', label: 'Games', icon: GameController03Icon },
          { href: '/categories/utilities', label: 'Utilities', icon: Wrench01Icon }
        ]
      }
    },
    children: <div className='h-dvh flex-1 bg-linear-to-r from-amber-200 via-rose-500 to-indigo-950' />
  }
}

export default meta
type Story = StoryObj<typeof StorefrontSidebar>

const use = async (canvas: HTMLElement) => {
  await userEvent.click(within(canvas).getByRole('searchbox', { name: 'Search apps' }))
  return within(canvas).findByRole('combobox', { name: 'Search apps' })
}

/** Before a word is typed: what the reader searched for last. */
export const Recent: Story = {
  play: async (context) => {
    await use(context.canvasElement)
    const group = await screen.findByRole('group', { name: 'Recent' })
    // What is on the glass fades in.
    await waitFor(() => expect(group).toBeVisible())
  }
}

export const Typing: Story = {
  play: async (context) => {
    await userEvent.type(await use(context.canvasElement), 'ut')
    const option = await screen.findByRole('option', { name: 'Utilities' })
    await waitFor(() => expect(option).toBeVisible())
  }
}
