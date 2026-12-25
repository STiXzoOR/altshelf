import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CategoryChip } from '@/components/storefront/category-chip'

/** The way into a category's page, as a pill of glass. */
const meta: Meta<typeof CategoryChip> = {
  title: 'Storefront/Category chip',
  component: CategoryChip,
  args: { label: 'Games', href: '/games' }
}

export default meta
type Story = StoryObj<typeof CategoryChip>

export const Default: Story = {}
