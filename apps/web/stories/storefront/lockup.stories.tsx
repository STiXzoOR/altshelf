import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import type { Listing } from '@altshelf/constants/catalog'
import { DELTA, DELTA_BETA, LABEL_WORDS, LISTINGS, PROVENANCE } from '@altshelf/constants/test-support/catalog'
import { ItemGroup } from '@altshelf/ui/components/item'
import { GetButton } from '@/components/storefront/get-flow'
import { Lockup } from '@/components/storefront/lockup'
import { appTarget } from '@/modules/storefront/get-links'

/** The one app row: a list's at 56, a card's at 48 and a page title's at 64, with what there is to know beneath. */
const meta: Meta<typeof Lockup> = {
  title: 'Storefront/Lockup',
  component: Lockup,
  parameters: { layout: 'padded' },
  args: {
    listing: DELTA,
    size: 56,
    action: <GetButton target={appTarget(DELTA)} label='Get' />,
    href: '/apps/delta',
    labelWords: LABEL_WORDS
  },
  decorators: [
    (Story) => (
      <div className='max-w-md'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof Lockup>

const MATURE: Listing = {
  ...DELTA,
  app: { ...DELTA.app, labels: ['mature', 'tweaked', 'jailbreak', 'patreon'], sensitive: true }
}

/** Its Get stands beside the link, never inside it. */
export const Default: Story = {}

/** On a page that has said what there is to get, a row is its link alone. */
export const TheLinkAlone: Story = { args: { action: undefined } }

/** The size under a page's title, where the app is what the page is about. */
export const AsAHeading: Story = { args: { size: 64, heading: true, morph: true } }

/** The size in a card, one line under the name. */
export const InACard: Story = { args: { size: 48 } }

/** Two builds with one name are told apart by a label. */
export const WithALabel: Story = { args: { listing: DELTA_BETA } }

/** The icon is blurred while the reader's setting says so, and what lifts it stands over the link. */
export const Mature: Story = { args: { listing: MATURE, revealLabel: 'Show this artwork' } }

/** Over artwork: white words, translucent labels and a clear pill. */
export const OnColour: Story = {
  render: () => (
    <div className='flex flex-col gap-4 rounded-4xl bg-tint p-5'>
      <Lockup
        listing={DELTA}
        size={48}
        tone='on-colour'
        action={<GetButton target={appTarget(DELTA)} label='Get' tone='clear' />}
        href='/apps/delta'
        labelWords={LABEL_WORDS}
      />
      <Lockup
        listing={DELTA_BETA}
        size={48}
        tone='on-colour'
        action={<GetButton target={appTarget(DELTA_BETA)} label='Get' tone='clear' />}
        href='/apps/b'
        labelWords={LABEL_WORDS}
      />
      <Lockup listing={MATURE} size={48} tone='on-colour' href='/apps/c' labelWords={LABEL_WORDS} />
    </div>
  )
}

/** A ranked list, with a hairline under every row but the last. */
export const Ranked: Story = {
  render: () => (
    <ItemGroup className='gap-0'>
      {[...LISTINGS, PROVENANCE].map((listing, index) => (
        // A row is the link, and a link cannot also be a list item, so the list semantics go on a wrapper.
        <div key={listing.app.bundleId} role='listitem'>
          <Lockup
            listing={listing}
            size={56}
            rank={index + 1}
            rule={index < LISTINGS.length}
            action={<GetButton target={appTarget(listing)} label='Get' />}
            href={`/apps/${encodeURIComponent(listing.app.bundleId)}`}
            labelWords={LABEL_WORDS}
          />
        </div>
      ))}
    </ItemGroup>
  )
}
