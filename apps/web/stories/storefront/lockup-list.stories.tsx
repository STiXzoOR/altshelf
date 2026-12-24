import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CLIP, DELTA, DELTA_BETA, DOLPHIN, LABEL_WORDS, PROVENANCE } from '@altshelf/constants/test-support/catalog'
import { LockupList } from '@/components/storefront/lockup-list'

/** Every app of a page that is a list: a category, or all of the emulators. */
const meta: Meta<typeof LockupList> = {
  title: 'Storefront/Lockup list',
  component: LockupList,
  parameters: { layout: 'padded' },
  args: {
    listings: [DELTA, CLIP, DOLPHIN, DELTA_BETA, PROVENANCE],
    label: 'Emulators',
    getLabel: 'View',
    labelWords: LABEL_WORDS,
    revealLabel: 'Show',
    hrefFor: (bundleId) => `/apps/${bundleId}`
  }
}

export default meta
type Story = StoryObj<typeof LockupList>

export const Default: Story = {}
