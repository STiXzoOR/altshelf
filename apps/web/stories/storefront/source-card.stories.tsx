import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { FRINGE, SOURCES, STIX } from '@altshelf/constants/test-support/catalog'
import { SourceCard } from '@/components/storefront/source-card'

/** A publisher in the hub's directory: a Top Charts card. The mark is round, where an app's icon is a squircle. */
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

/** The directory's grid (§19.3): two across on a phone, five on a wide desktop, ranked by apps carried. */
export const AsADirectory: Story = {
  render: () => (
    <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6 xl:grid-cols-5'>
      {[...SOURCES, ...SOURCES, STIX].map((source, index) => (
        <SourceCard
          key={`${source.slug}-${index}`}
          source={source}
          href={`/sources/${source.slug}`}
          appCountLabel={source.appCount === 1 ? '1 app' : `${source.appCount} apps`}
          trustLabels={TRUST}
          healthLabels={HEALTH}
          flagLabels={FLAGS}
          rank={index + 1}
        />
      ))}
    </div>
  )
}
