import { useRef, useState } from 'react'
import { FeatherIcon, Layers01Icon, Store01Icon } from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, within } from 'storybook/test'
import { StoreMenuPanel } from '@/components/storefront/store-menu-panel'
import type { StoreFilter } from '@/hooks/use-store'

const OPTIONS = [
  { value: 'all', label: 'Every store', inPhrase: 'every store', icon: Layers01Icon },
  { value: 'pal', label: 'AltStore PAL', icon: Store01Icon },
  { value: 'feather', label: 'Feather', icon: FeatherIcon }
] as const

/** The button with its menu, which `store-menu` puts in the place of its own once it has come. */
function Switcher() {
  const [store, setStore] = useState<StoreFilter>('pal')
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    <StoreMenuPanel
      label='Store'
      connective='for'
      options={OPTIONS}
      store={store}
      onChoose={setStore}
      triggerRef={triggerRef}
    />
  )
}

const meta: Meta<typeof Switcher> = {
  title: 'Storefront/StoreMenuPanel',
  component: Switcher,
  parameters: { layout: 'centered' }
}

export default meta
type Story = StoryObj<typeof Switcher>

/** Open, with the reader's store checked. */
export const Open: Story = {
  play: async (context) => {
    await userEvent.click(within(context.canvasElement).getByRole('button', { name: /AltStore PAL/ }))
    const page = within(document.body)
    await expect(await page.findByRole('menuitemradio', { name: 'AltStore PAL' })).toBeChecked()
  }
}
