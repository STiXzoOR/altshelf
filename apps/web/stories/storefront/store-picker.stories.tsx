import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, screen, userEvent, within } from 'storybook/test'
import { StorePicker, StorePickerButton } from '@/components/storefront/store-picker'
import { storeOptions } from '@/modules/shell/store-options'

const OPTIONS = storeOptions({
  all: 'Every store',
  pal: 'PAL',
  classic: 'Classic',
  sidestore: 'SideStore',
  feather: 'Feather',
  livecontainer: 'LiveContainer'
})

/** The store switcher's words as a phone sheet, behind the pill at the end of a page's title. */
const meta: Meta<typeof StorePicker> = {
  title: 'Storefront/Store picker',
  component: StorePicker,
  parameters: { layout: 'fullscreen' },
  globals: { viewport: { value: 'phone', isRotated: false } },
  args: {
    trigger: <StorePickerButton label='Store' option={OPTIONS[0]!} />,
    title: 'Get opens',
    closeLabel: 'Close',
    options: OPTIONS,
    names: {
      all: 'Every store',
      pal: 'AltStore PAL',
      classic: 'AltStore Classic',
      sidestore: 'SideStore',
      feather: 'Feather',
      livecontainer: 'LiveContainer'
    },
    lines: {
      all: 'Shows every app, and asks which store each time you tap Get.',
      pal: 'Adds the source to AltStore PAL, which installs from it.',
      classic: 'Adds the source to AltStore Classic, which installs from it.',
      sidestore: 'Adds the source to SideStore, which installs from it.',
      feather: 'Sends the app to Feather, which signs it with your own certificate.',
      livecontainer: 'Sends the app to LiveContainer, which runs it inside itself, without app extensions.'
    },
    note: 'Choosing a store lists only what it can install.'
  },
  decorators: [
    (Story) => (
      <div className='h-dvh p-6'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof StorePicker>

export const Closed: Story = {}

export const Open: Story = {
  play: async (context) => {
    await userEvent.click(within(context.canvasElement).getByRole('button', { name: 'Store: Every store' }))
    await expect(await screen.findByRole('dialog', { name: 'Get opens' })).toBeVisible()
  }
}

/** As the pill opens it, with the way to the guide as its last line. */
export const WithTheGuide: Story = {
  args: { help: { lead: 'New to this?', label: 'How installing works', href: '/guide' } },
  play: Open.play!
}

/** The settings' own row: a plain fill, because the sheet under it is where the glass is. */
export const FromTheSettings: Story = {
  args: { trigger: <StorePickerButton label='Store' option={OPTIONS[0]!} tone='plain' /> }
}
