import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CLIP, DELTA, PROVENANCE } from '@altshelf/constants/test-support/catalog'
import { HeroCard } from '@/components/storefront/hero-card'

/**
 * `apps.apple.com`'s expanded-media card: the screenshot standing at the card's height on the publisher's colour,
 * the words at the foot over a masked blur, the lockup after a hairline. One link over the whole card.
 */
const meta: Meta<typeof HeroCard> = {
  title: 'Storefront/Hero card',
  component: HeroCard,
  parameters: { layout: 'padded' },
  args: { listing: DELTA, eyebrow: 'New app', actionLabel: 'View', href: '/apps/delta' }
}

export default meta
type Story = StoryObj<typeof HeroCard>

export const Default: Story = {}

/** No screenshots but a tint: the icon stands where the picture would, large on the publisher's colour. */
export const OnlyATint: Story = { args: { listing: PROVENANCE, eyebrow: 'Games', href: '/apps/provenance' } }

/** No screenshots and no tint: the key colour is the ground. */
export const NothingFromThePublisher: Story = {
  args: { listing: CLIP, eyebrow: 'Utilities', href: '/apps/clip' }
}

/** Artwork from a flagged source, blurred until the reader lifts it. Toggle `html[data-nsfw]` to see the control. */
export const Sensitive: Story = {
  args: { listing: { ...DELTA, app: { ...DELTA.app, sensitive: true } }, revealLabel: 'Show this artwork' }
}
