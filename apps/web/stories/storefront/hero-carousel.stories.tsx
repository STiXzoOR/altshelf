import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CLIP, DELTA, LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import { HeroCarousel } from '@/components/storefront/hero-carousel'

/**
 * The Apps page's lead: the featured apps as editorial cards in a paged strip, over the page wash. The wash measures
 * against the chrome's root, which the decorator stands in for.
 */
const meta: Meta<typeof HeroCarousel> = {
  title: 'Storefront/HeroCarousel',
  component: HeroCarousel,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <main className='relative isolate px-(--gutter) pt-16 pb-10'>
        <Story />
      </main>
    )
  ],
  args: {
    listings: [DELTA, CLIP],
    label: 'Featured',
    eyebrowFor: () => 'Featured',
    hrefFor: (bundleId) => `/apps/${bundleId}`,
    actionLabel: 'Get',
    labelWords: LABEL_WORDS,
    shelfWords: { previous: 'Scroll back', next: 'Scroll forward' },
    pagesLabel: 'Pages',
    pageLabel: (page: number) => `Page ${page}`,
    revealLabel: 'Show this artwork'
  }
}

export default meta
type Story = StoryObj<typeof HeroCarousel>

export const Default: Story = {}
