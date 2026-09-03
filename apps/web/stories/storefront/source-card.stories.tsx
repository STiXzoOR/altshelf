import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { FRINGE, SOURCES, STIX } from '@altshelf/constants/test-support/catalog'
import { ItemGroup } from '@altshelf/ui/components/item'
import { SourceCard } from '@/components/storefront/source-card'

/** A publisher in the hub's directory. The mark is round, where an app's icon is a squircle. */
const TRUST = { official: 'Official', developer: 'Developer', community: 'Community', unverified: 'Unverified' }
const HEALTH = { healthy: 'Updating normally', degraded: 'Last update failed', unreachable: 'Feed unreachable' }
const FLAGS = { nsfw: 'Adult', tweaked: 'Tweaked', jailbreak: 'Jailbreak' }

const meta: Meta<typeof SourceCard> = {
  title: 'Storefront/Source card',
  component: SourceCard,
  parameters: { layout: 'padded' },
  args: {
    source: STIX,
    href: '/sources/stix',
    appCountLabel: '42 apps',
    trustLabels: TRUST,
    healthLabels: HEALTH,
    flagLabels: FLAGS
  }
}

export default meta
type Story = StoryObj<typeof SourceCard>

export const Default: Story = {}

/** Unreviewed, flagged and failing its health check. */
export const EveryWarning: Story = { args: { source: FRINGE, href: '/sources/fringe', appCountLabel: '1 app' } }

export const AsADirectory: Story = {
  render: () => (
    <ItemGroup className='max-w-2xl gap-2'>
      {SOURCES.map((source) => (
        // A card is the link, and a link cannot also be a list item — so the list semantics go on a wrapper.
        <div key={source.slug} role='listitem'>
          <SourceCard
            source={source}
            href={`/sources/${source.slug}`}
            appCountLabel={source.appCount === 1 ? '1 app' : `${source.appCount} apps`}
            trustLabels={TRUST}
            healthLabels={HEALTH}
            flagLabels={FLAGS}
          />
        </div>
      ))}
    </ItemGroup>
  )
}
