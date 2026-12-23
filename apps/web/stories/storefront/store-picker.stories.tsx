import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, screen, userEvent, within } from 'storybook/test'
import { StorePicker, StorePickerButton } from '@/components/storefront/store-picker'
import { storeOptions } from '@/modules/shell/store-options'

/** The store switcher's words as a phone sheet, behind the "for every store ⌄" pill under Today's title. */
const meta: Meta<typeof StorePicker> = {
  title: 'Storefront/Store picker',
  component: StorePicker,
  parameters: { layout: 'fullscreen' },
  globals: { viewport: { value: 'phone', isRotated: false } },
  args: {
    trigger: <StorePickerButton label='Store' connective='for' store='every store' />,
    title: 'Get opens',
    options: storeOptions({
      all: 'every store',
      pal: 'PAL',
      classic: 'Classic',
      sidestore: 'SideStore',
      feather: 'Feather',
      livecontainer: 'LiveContainer'
    }),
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
    await userEvent.click(within(context.canvasElement).getByRole('button', { name: 'Store: for every store' }))
    await expect(await screen.findByRole('dialog', { name: 'Get opens' })).toBeVisible()
  }
}

/** The settings' own row: a plain fill, because the sheet under it is where the glass is. */
export const FromTheSettings: Story = {
  args: { trigger: <StorePickerButton label='Store' store='every store' tone='plain' /> }
}
