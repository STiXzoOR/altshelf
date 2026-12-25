import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { LABEL_WORDS, MANY } from '@altshelf/constants/test-support/catalog'
import { LockupColumns } from '@/components/storefront/lockup-columns'

/**
 * The App Store's "Top Free" shelf: columns of three small lockups that snap per column. Switch the viewport: a
 * phone shows one column with the edge of the next, a desktop three with the arrows on hover.
 */
const meta: Meta<typeof LockupColumns> = {
  title: 'Storefront/Lockup columns',
  component: LockupColumns,
  parameters: { layout: 'padded' },
  args: {
    listings: MANY,
    label: 'New and updated',
    getLabel: 'Get',
    labelWords: LABEL_WORDS,
    shelfWords: { previous: 'Scroll back', next: 'Scroll forward' },
    hrefFor: (bundleId: string) => `/apps/${encodeURIComponent(bundleId)}`
  }
}

export default meta
type Story = StoryObj<typeof LockupColumns>

export const Default: Story = {}

/** Carried by the most sources: the position before each icon, as Top Charts numbers its rows. */
export const Ranked: Story = { args: { label: 'Carried by the most sources', ranked: true } }

/** Four listings: one full column and one with a single row, which still holds its place. */
export const AShortShelf: Story = { args: { listings: MANY.slice(0, 4) } }
