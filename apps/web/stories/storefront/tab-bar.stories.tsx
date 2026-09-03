import { Home01Icon, News01Icon, Search01Icon, Settings01Icon } from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { TabBar } from '@/components/storefront/tab-bar'

/**
 * Phone and tablet only. It slides away on the way down the page and returns on the way up, unless the reader has
 * asked for less motion, in which case it never moves.
 */
const meta: Meta<typeof TabBar> = {
  title: 'Storefront/Tab bar',
  component: TabBar,
  parameters: { layout: 'fullscreen' },
  args: {
    label: 'Primary',
    items: [
      { href: '/', label: 'Home', icon: Home01Icon, current: true },
      { href: '/apps', label: 'Apps', icon: Search01Icon },
      { href: '/news', label: 'News', icon: News01Icon }
    ],
    settings: { label: 'Settings', icon: Settings01Icon, onOpen: () => undefined }
  },
  decorators: [
    (Story) => (
      <div className='relative h-48 bg-muted/40'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof TabBar>

export const Default: Story = {}

/** A section other than the first, so the current marker moves. */
export const OnAnotherSection: Story = {
  args: {
    items: [
      { href: '/', label: 'Home', icon: Home01Icon },
      { href: '/apps', label: 'Apps', icon: Search01Icon, current: true },
      { href: '/news', label: 'News', icon: News01Icon }
    ]
  }
}
