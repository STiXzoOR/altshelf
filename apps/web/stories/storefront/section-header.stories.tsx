import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { SectionHeader } from '@/components/storefront/section-header'

/**
 * iOS's section title with See all at the right on a phone; `apps.apple.com`'s title-as-link with a chevron from
 * `lg`. One link either way — switch the viewport to see it change shape.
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

/** The App Store's front puts a sentence under some titles: "What to stream, play, and enjoy". */
export const WithALede: Story = {
  args: { title: 'Top sources', lede: 'The publishers carrying the most.', href: '/sources', linkLabel: 'See all' }
}
