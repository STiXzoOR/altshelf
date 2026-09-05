import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CLIP, DELTA } from '@altshelf/constants/test-support/catalog'
import { HeroCarousel } from '@/components/storefront/hero-carousel'

/** The Apps page's lead: the expanded-media cards as a paged shelf under the first card's ambient glow. */
const meta: Meta<typeof HeroCarousel> = {
  title: 'Storefront/HeroCarousel',
  component: HeroCarousel,
  parameters: { layout: 'padded' },
  args: {
    listings: [DELTA, CLIP],
    label: 'Featured',
    eyebrowFor: () => 'Featured',
    hrefFor: (bundleId) => `/apps/${bundleId}`,
    actionLabel: 'View',
    revealLabel: 'Show this artwork'
  }
}

export default meta
type Story = StoryObj<typeof HeroCarousel>

export const Default: Story = {}
