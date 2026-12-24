import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { FRINGE, LABEL_WORDS, STIX } from '@altshelf/constants/test-support/catalog'
import { Button } from '@altshelf/ui/components/button'
import { SourceRow } from '@/components/storefront/source-row'

/** One source as a row. Its Add is the real one on a page; here a stand-in. */
const meta: Meta<typeof SourceRow> = {
  title: 'Storefront/Source row',
  component: SourceRow,
  parameters: { layout: 'padded' },
  args: {
    source: { ...STIX, trust: 'official', subtitle: 'A home for apps that push the boundaries of iOS.' },
    href: '/sources/stix',
    appCountLabel: '42 apps',
    trustLabels: { official: 'Official', developer: 'Developer', community: 'Community', unverified: 'Unverified' },
    healthLabels: { healthy: 'Online', degraded: 'Couldn’t be read', unreachable: 'Couldn’t be read' },
    labelWords: LABEL_WORDS,
    action: (
      <Button variant='pill' size='pill' aria-label='Add STiX Apps'>
        Add
      </Button>
    )
  }
}

export default meta
type Story = StoryObj<typeof SourceRow>

export const Default: Story = {}

/** A card, except on a phone. */
export const Card: Story = { args: { isCard: true } }

/** Unreviewed, flagged and not answering. */
export const EveryWarning: Story = { args: { isCard: true, source: FRINGE, appCountLabel: '1 app' } }
