import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { IntentLink } from '@/components/storefront/intent-link'

/** A link that prefetches when a pointer, the focus or a finger reaches it. It has no look of its own. */
const meta: Meta<typeof IntentLink> = {
  title: 'Storefront/Intent link',
  component: IntentLink,
  args: { href: '/apps', children: 'Every app', className: 'font-medium text-primary hover:underline' }
}

export default meta
type Story = StoryObj<typeof IntentLink>

export const Default: Story = {}
