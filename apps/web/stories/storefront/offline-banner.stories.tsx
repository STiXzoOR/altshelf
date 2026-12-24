import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'
import { OfflineBanner } from '@/components/storefront/offline-banner'

/** Shown while the browser says there is no network, which the story says for it. */
const meta: Meta<typeof OfflineBanner> = {
  title: 'Storefront/Offline banner',
  component: OfflineBanner,
  parameters: { layout: 'fullscreen' },
  args: { message: 'You’re offline. Showing what you saw last.' },
  beforeEach: () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false })
    return () => {
      Reflect.deleteProperty(navigator, 'onLine')
    }
  },
  decorators: [
    (Story) => (
      <div className='min-h-60 pt-4'>
        <Story />
        <p className='px-(--gutter) text-body'>The page the reader opened before.</p>
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof OfflineBanner>

export const Offline: Story = {
  play: async (context) => {
    await expect(context.canvas.getByRole('status')).toHaveTextContent('You’re offline. Showing what you saw last.')
  }
}

export const German: Story = { args: { message: 'Du bist offline. Du siehst, was du zuletzt geöffnet hast.' } }
