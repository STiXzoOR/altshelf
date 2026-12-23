import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CategoryChip } from '@/components/storefront/category-chip'

/** `aria-pressed`, not colour alone: a chosen chip has to be distinguishable by something a reader can hear. */
const meta: Meta<typeof CategoryChip> = {
  title: 'Storefront/Category chip',
  component: CategoryChip,
  args: { label: 'Games', pressed: false, onPress: () => undefined }
}

export default meta
type Story = StoryObj<typeof CategoryChip>

export const Default: Story = {}

export const Pressed: Story = { args: { pressed: true } }

/** Where a chip is a way into a page it is a link. */
export const ALink: Story = { render: () => <CategoryChip label='Games' href='/categories/games' /> }
