import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { DELTA, PROVENANCE } from '@altshelf/constants/test-support/catalog'
import { AmbientBackground } from '@/components/storefront/ambient-background'

/**
 * The wash behind the top of the Apps and grouping pages: one layer per hero card, the current one showing. The
 * box measures itself against a positioned ancestor, which this story supplies as the chrome's `main` would.
 */
const meta: Meta<typeof AmbientBackground> = {
  title: 'Storefront/Ambient background',
  component: AmbientBackground,
  parameters: { layout: 'fullscreen' },
  args: {
    artworks: [DELTA.app.screenshots?.[0]?.url, PROVENANCE.app.iconUrl],
    current: 0
  },
  decorators: [
    (Story) => (
      <div className='relative isolate min-h-[60rem] overflow-hidden'>
        <Story />
        <p className='p-10 text-large-title font-bold'>Apps</p>
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof AmbientBackground>

export const Default: Story = {}

/** The strip on its second card: the first layer fades out, the second in. */
export const SecondCard: Story = { args: { current: 1 } }
