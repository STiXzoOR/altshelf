import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import { Screenshots } from '@/components/storefront/screenshots'

/**
 * The tabs are Base UI's. The Astro original hand-wrote about twenty-five lines of `keydown` handling to move
 * between two of them and still supported neither Home nor End; arrow keys and roving focus come free here.
 */
const meta: Meta<typeof Screenshots> = {
  title: 'Storefront/Screenshots',
  component: Screenshots,
  parameters: { layout: 'padded' },
  args: {
    screenshots: DELTA.app.screenshots ?? [],
    appName: 'Delta',
    label: 'Screenshots',
    deviceLabels: { iphone: 'iPhone', ipad: 'iPad' },
    closeLabel: 'Close'
  }
}

export default meta
type Story = StoryObj<typeof Screenshots>

export const BothDevices: Story = {}

/** One family, so no tablist: a control that chooses between one thing is not a control. */
export const OneDevice: Story = {
  args: { screenshots: (DELTA.app.screenshots ?? []).filter((shot) => shot.device === 'iphone') }
}

/** Nothing published, so nothing rendered — not an empty section with a heading. */
export const None: Story = { args: { screenshots: [] } }
