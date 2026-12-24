import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { SectionHeader } from '@/components/storefront/section-header'

/** The title row, and at its end the way to the whole list. */
const meta: Meta<typeof SectionHeader> = {
  title: 'Storefront/Section header',
  component: SectionHeader,
  parameters: { layout: 'padded' },
  args: { title: 'New and updated' }
}

export default meta
type Story = StoryObj<typeof SectionHeader>

export const Default: Story = {}

export const WithASeeAllLink: Story = { args: { href: '/apps', linkLabel: 'See All' } }

/** The App Store's front puts a sentence under some titles: "What to stream, play, and enjoy". */
export const WithALede: Story = {
  args: { title: 'Top sources', lede: 'The publishers carrying the most.', href: '/sources', linkLabel: 'See All' }
}
