import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { SectionHeader } from '@/components/storefront/section-header'

/**
 * A large title on a phone and a smaller shelf title from `lg`, which is the App Store's own reversal: the phone
 * screen leads with the section name, the desktop one leads with the content.
 */
const meta: Meta<typeof SectionHeader> = {
  title: 'Storefront/Section header',
  component: SectionHeader,
  parameters: { layout: 'padded' },
  args: { title: 'New and updated' }
}

export default meta
type Story = StoryObj<typeof SectionHeader>

export const Default: Story = {}

export const WithASeeAllLink: Story = { args: { href: '/apps', linkLabel: 'See all' } }

export const AsAPageTitle: Story = { args: { level: 1, title: 'Apps' } }
