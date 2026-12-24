import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Input } from '@altshelf/ui/components/input'
import { PageTitle } from '@/components/storefront/page-title'

/**
 * Every hub page's large title. Below `lg` it is iOS's large title with the control under it; from `lg` it is
 * `apps.apple.com`'s page title with the control beside it. Switch the viewport to see both.
 */
const meta: Meta<typeof PageTitle> = {
  title: 'Storefront/Page title',
  component: PageTitle,
  parameters: { layout: 'padded' },
  args: { title: 'Apps' }
}

export default meta
type Story = StoryObj<typeof PageTitle>

export const Default: Story = {}

export const WithALede: Story = {
  args: { title: 'Sources', lede: 'Every source AltShelf indexes, and what a reviewer decided about who publishes it.' }
}

/** A category, which is a page under Apps: the way back is above the title, on a phone and an iPad. */
export const WithAWayBack: Story = {
  args: { title: 'Utilities', back: { href: '/apps', label: 'Back' } }
}

/** The browse page: the search field beside the title from `lg`, under it below. */
export const WithATrailingControl: Story = {
  args: {
    title: 'Apps',
    lede: 'Every app across every source AltShelf indexes.',
    trailing: <Input type='search' placeholder='Search' aria-label='Search apps' />
  }
}

/** Today, which says its day over the title. */
export const WithAnEyebrow: Story = { args: { title: 'Today', eyebrow: 'Wednesday 23 December' } }
