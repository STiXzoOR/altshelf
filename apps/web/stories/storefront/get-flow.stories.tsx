import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, screen, userEvent, waitFor, within } from 'storybook/test'
import { CARRIERS, DELTA, LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import { ItemGroup } from '@altshelf/ui/components/item'
import { GetButton } from '@/components/storefront/get-flow'
import { Lockup } from '@/components/storefront/lockup'
import { appTarget, resolvedApp } from '@/modules/storefront/get-links'

const RESOLVED = resolvedApp(
  DELTA.app,
  '/apps/com.rileytestut.Delta',
  CARRIERS.map((carrier) => ({ ...carrier, downloadUrl: 'https://cdn.example.invalid/delta.ipa', size: 207_000_000 }))
)

/** Get on a row, and the page's one panel: a sheet on a phone, a popover beside the button on an iPad and a desktop. */
const meta: Meta<typeof GetButton> = {
  title: 'Storefront/Get flow',
  component: GetButton,
  parameters: { layout: 'fullscreen' },
  args: { target: appTarget(DELTA), resolved: RESOLVED, label: 'Get' },
  render: (args) => (
    <ItemGroup className='h-dvh max-w-md p-6'>
      <div role='listitem'>
        <Lockup
          listing={DELTA}
          size={56}
          href='/apps/delta'
          labelWords={LABEL_WORDS}
          action={<GetButton {...args} />}
        />
      </div>
    </ItemGroup>
  )
}

export default meta
type Story = StoryObj<typeof GetButton>

const open: NonNullable<Story['play']> = async (context) => {
  document.cookie = 'altshelf-store=all; path=/'
  await userEvent.click(within(context.canvasElement).getByRole('button', { name: 'Get Delta' }))
  const words = await screen.findByText(/AltShelf never hosts apps/)
  // It fades in.
  await waitFor(() => expect(words).toBeVisible())
}

export const ARow: Story = {}

export const OnAPhone: Story = { globals: { viewport: { value: 'phone', isRotated: false } }, play: open }

export const OnAnIPad: Story = { globals: { viewport: { value: 'tablet', isRotated: false } }, play: open }

export const OnADesktop: Story = { globals: { viewport: { value: 'desktop', isRotated: false } }, play: open }

/** The page's own Get, on the publisher's artwork. */
export const OnAHeader: Story = {
  args: { tone: 'header' },
  render: (args) => (
    <div className='bg-[oklch(0.4_0.2_290)] p-10'>
      <GetButton {...args} />
    </div>
  )
}
