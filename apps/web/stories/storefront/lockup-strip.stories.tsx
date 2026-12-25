import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { LABEL_WORDS, MANY } from '@altshelf/constants/test-support/catalog'
import { LockupStrip } from '@/components/storefront/lockup-strip'

/**
 * The rows of `lockup-columns`, which hands them over as data. What is past the shelf's edge is drawn once the shelf is
 * near the screen, so here, where it is on it, all of them are.
 */
const meta: Meta<typeof LockupStrip> = {
  title: 'Storefront/Lockup strip',
  component: LockupStrip,
  parameters: { layout: 'padded' },
  args: {
    rows: MANY.map((listing) => ({ listing, href: `/apps/${encodeURIComponent(listing.app.bundleId)}` })),
    label: 'New and updated',
    columns: '[grid-auto-columns:min(86vw,340px)]',
    gap: 'shelf-gap-5',
    getLabel: 'Get',
    labelWords: LABEL_WORDS,
    shelfWords: { previous: 'Scroll back', next: 'Scroll forward' }
  }
}

export default meta
type Story = StoryObj<typeof LockupStrip>

export const Default: Story = {}
