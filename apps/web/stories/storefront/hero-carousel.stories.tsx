import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CLIP, DELTA, LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import { HeroCarousel } from '@/components/storefront/hero-carousel'

/**
 * The Apps page's lead: the expanded-media cards as a paged shelf, with the ambient background behind the page's
 * top. The background measures itself against a positioned ancestor, which the decorator supplies as the chrome's
 * `main` does.
 */
const meta: Meta<typeof HeroCarousel> = {
  title: 'Storefront/HeroCarousel',
  component: HeroCarousel,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <main className='relative isolate px-10 pt-16 pb-10'>
        <Story />
      </main>
    )
  ],
  args: {
    listings: [DELTA, CLIP],
    label: 'Featured',
    eyebrowFor: () => 'Featured',
    hrefFor: (bundleId) => `/apps/${bundleId}`,
    actionLabel: 'View',
    labelWords: LABEL_WORDS,
    revealLabel: 'Show this artwork'
  }
}

export default meta
type Story = StoryObj<typeof HeroCarousel>

export const Default: Story = {}
