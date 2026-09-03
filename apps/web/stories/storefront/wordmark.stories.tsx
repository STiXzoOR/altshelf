import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Wordmark } from '@/components/storefront/wordmark'

/** The first word carries the brand face; the rest trails it. The space between them is a real character. */
const meta: Meta<typeof Wordmark> = {
  title: 'Storefront/Wordmark',
  component: Wordmark,
  args: { name: 'STiX Apps' }
}

export default meta
type Story = StoryObj<typeof Wordmark>

export const Default: Story = {}

export const OneWord: Story = { args: { name: 'Delta' } }

/** For a narrow sidebar header, where the tail goes under the mark. */
export const Stacked: Story = { args: { stacked: true } }
