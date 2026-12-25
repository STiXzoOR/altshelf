import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { PageTitle } from '@/components/storefront/page-title'

/** Every hub page's large title. Switch the viewport to see it on each device. */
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

/** Today, which says its day over the title. */
export const WithAnEyebrow: Story = { args: { title: 'Today', eyebrow: 'Wednesday 23 December' } }
