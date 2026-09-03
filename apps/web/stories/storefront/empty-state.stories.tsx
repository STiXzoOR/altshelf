import { Search01Icon } from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { EmptyState } from '@/components/storefront/empty-state'

/**
 * Every string is the caller's. "No apps here" and "nothing matched your search" are different situations wearing
 * the same layout, so the component owns none of the words.
 */
const meta: Meta<typeof EmptyState> = {
  title: 'Storefront/Empty state',
  component: EmptyState,
  parameters: { layout: 'padded' },
  args: { title: 'No apps here', body: 'This source has not published any apps yet.' }
}

export default meta
type Story = StoryObj<typeof EmptyState>

export const Default: Story = {}

export const WithAWayOut: Story = {
  args: {
    icon: Search01Icon,
    title: 'Nothing matched',
    body: 'No app in this source matches what you typed.',
    actionHref: '/apps',
    actionLabel: 'Browse everything'
  }
}
