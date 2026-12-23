import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CLIP, DELTA, LABEL_WORDS, NEWS, PROVENANCE } from '@altshelf/constants/test-support/catalog'
import { Button } from '@altshelf/ui/components/button'
import { EditorialCard } from '@/components/storefront/editorial-card'
import { tintStyle } from '@/lib/tint'

/**
 * The one card with a picture and a headline: a hero, a Today card and what a source features. Toggle the scheme and
 * `html[data-nsfw]`: the card keeps its own colours in both, and a mature app's pictures are blurred.
 */
const meta: Meta<typeof EditorialCard> = {
  title: 'Storefront/Editorial card',
  component: EditorialCard,
  parameters: { layout: 'padded' },
  args: {
    variant: 'expanded',
    listing: DELTA,
    eyebrow: 'Games',
    href: '/apps/delta',
    pill: 'View',
    labelWords: LABEL_WORDS,
    revealLabel: 'Show this artwork'
  },
  decorators: [
    (Story) => (
      <div className='max-w-xl'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof EditorialCard>

const MATURE = { ...DELTA, app: { ...DELTA.app, labels: ['mature'] as const, sensitive: true } }

export const Expanded: Story = {}

/** No screenshots: the icon stands large on the publisher's colour. */
export const ExpandedOnATint: Story = { args: { listing: PROVENANCE, href: '/apps/provenance' } }

export const ExpandedMature: Story = { args: { listing: MATURE } }

export const Today: Story = { args: { variant: 'today' } }

/** No screenshots and no colour: the key colour is the ground. */
export const TodayOnATint: Story = {
  args: { variant: 'today', listing: CLIP, eyebrow: 'Utilities', href: '/apps/clip' }
}

export const TodayMature: Story = { args: { variant: 'today', listing: MATURE } }

/** A story brings its own picture, colour and words, and Get lies over the card's link. */
export const AStory: Story = {
  args: {
    variant: 'today',
    eyebrow: 'Happening now',
    title: NEWS[0]!.title,
    blurb: NEWS[0]!.caption,
    image: NEWS[0]!.imageUrl,
    tint: tintStyle(NEWS[0]!.tint),
    action: (
      <Button variant='glass' size='pill'>
        Get
      </Button>
    )
  }
}

/** The wide card of a row: its picture beside its words, except on a phone. */
export const Stretched: Story = {
  args: { ...AStory.args, stretch: true },
  decorators: [(Story) => <Story />]
}
