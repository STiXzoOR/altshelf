import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { HealthLine } from '@/components/storefront/health-line'

/** What a page says when its source could not be read. A healthy source has none. */
const meta: Meta<typeof HealthLine> = {
  title: 'Storefront/Health line',
  component: HealthLine,
  parameters: { layout: 'padded' },
  args: {
    health: 'unreachable',
    line: 'AltShelf couldn’t read this source since 3 October 2026. Showing what it last said.'
  }
}

export default meta
type Story = StoryObj<typeof HealthLine>

export const Unreachable: Story = {}
