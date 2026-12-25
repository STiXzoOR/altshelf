import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CARRIERS, LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import { Button } from '@altshelf/ui/components/button'
import { AvailableFrom } from '@/components/storefront/available-from'

/**
 * The recommended copy on the page, and every other one behind the row under it. Each has a Get of its own, which on the
 * page is the real one; here a stand-in.
 */
const meta: Meta<typeof AvailableFrom> = {
  title: 'Storefront/Available from',
  component: AvailableFrom,
  parameters: { layout: 'padded' },
  args: {
    carriers: CARRIERS,
    words: {
      heading: 'Available from',
      recommended: 'Recommended',
      others: 'Listed in 1 other source',
      title: 'Delta is in 2 sources',
      description: 'Get uses the recommended one, unless your store can’t install it.',
      why: 'Labels describe each source’s copy, not Delta itself.',
      close: 'Close'
    },
    trustLabels: { official: 'Official', developer: 'Developer', community: 'Community', unverified: 'Unverified' },
    healthLabels: { healthy: 'Updating normally', degraded: 'Last update failed', unreachable: 'Feed unreachable' },
    labelWords: LABEL_WORDS,
    versionLabel: (version) => `Version ${version}`,
    installFor: (carrier) => (
      <Button variant='pill' size='pill' aria-label={`Get from ${carrier.source.name}`}>
        Get
      </Button>
    )
  }
}

export default meta
type Story = StoryObj<typeof AvailableFrom>

export const Default: Story = {}

/** One source carries it, which is the ordinary case. */
export const OneSource: Story = { args: { carriers: CARRIERS.slice(0, 1) } }
