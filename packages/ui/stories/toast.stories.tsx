import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, screen, userEvent, waitFor, within } from 'storybook/test'
import { Button } from '@altshelf/ui/components/button'
import { toast, ToastProvider } from '@altshelf/ui/components/toast'
import { ColourfulPage } from './colourful-page'

/** A capsule of glass at the top of the screen. One goes by itself; the other waits for its reader and has a Close. */
const meta = {
  title: 'UI/Toast',
  component: ToastProvider,
  parameters: { layout: 'fullscreen' },
  args: { label: 'Notifications', closeLabel: 'Close' },
  render: (args) => (
    <ColourfulPage>
      <Button onClick={() => toast('Link copied', { id: 'copied' })}>Copy</Button>
      <Button
        onClick={() =>
          toast('Opening SideStore…', {
            id: 'opening',
            duration: Infinity,
            action: { label: 'Didn’t open? Get SideStore', href: 'https://sidestore.io' }
          })
        }
      >
        Open
      </Button>
      <ToastProvider {...args} />
    </ColourfulPage>
  ),
  beforeEach: () => () => toast.dismiss()
} satisfies Meta<typeof ToastProvider>

export default meta
type Story = StoryObj<typeof meta>

const showsBoth: NonNullable<Story['play']> = async (context) => {
  const canvas = within(context.canvasElement)
  await userEvent.click(canvas.getByRole('button', { name: 'Open' }))
  await userEvent.click(canvas.getByRole('button', { name: 'Copy' }))
  const region = within(await screen.findByRole('region', { name: 'Notifications' }))

  const copied = await region.findByText('Link copied')
  await waitFor(() => expect(copied).toBeVisible())
  await expect(region.getByRole('link', { name: 'Didn’t open? Get SideStore' })).toBeVisible()
  const box = () => region.getByText('Opening SideStore…').closest('li')!.getBoundingClientRect()
  await waitFor(() => expect(box().top).toBeGreaterThan(0))
  // Of what a scrollbar leaves, where it takes its own room: Windows and Linux.
  await expect(box().left).toBeGreaterThanOrEqual(8)
  await expect(box().right).toBeLessThanOrEqual(document.documentElement.clientWidth - 8)
}

export const Phone: Story = { globals: { viewport: { value: 'phone' } }, play: showsBoth }
export const Tablet: Story = { globals: { viewport: { value: 'tablet' } }, play: showsBoth }
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, play: showsBoth }
