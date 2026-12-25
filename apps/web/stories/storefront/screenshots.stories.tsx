import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import { Screenshots } from '@/components/storefront/screenshots'

const SHOTS = DELTA.app.screenshots ?? []

/** One shelf, in which every picture keeps its own shape. */
const meta: Meta<typeof Screenshots> = {
  title: 'Storefront/Screenshots',
  component: Screenshots,
  parameters: { layout: 'padded' },
  args: {
    screenshots: SHOTS,
    title: 'Preview',
    names: SHOTS.map((_, index) => `Delta, screenshot ${index + 1}`),
    closeLabel: 'Close',
    shelfWords: { previous: 'Scroll back', next: 'Scroll forward' },
    revealLabel: 'Show this artwork'
  }
}

export default meta
type Story = StoryObj<typeof Screenshots>

export const Default: Story = {}

/** From a mature app: each is blurred until the reader lifts it. */
export const Mature: Story = { args: { sensitive: true } }

/** Nothing published, so nothing rendered — not an empty section with a heading. */
export const None: Story = { args: { screenshots: [] } }
