import * as React from 'react'
import { Download01Icon, Layers01Icon, Store01Icon } from '@hugeicons/core-free-icons'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Segmented } from '@/components/storefront/segmented'

/**
 * A UI SDK toggle group underneath, which is where roving focus and the arrow keys come from — the original
 * hand-rolled `role="radiogroup"` on plain buttons and supported no keyboard navigation at all.
 */
const meta: Meta<typeof Segmented> = {
  title: 'Storefront/Segmented',
  component: Segmented,
  parameters: { layout: 'padded' }
}

export default meta
type Story = StoryObj<typeof Segmented>

const APPEARANCE = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' }
] as const

const STORES = [
  { value: 'all', label: 'All stores', icon: Layers01Icon },
  { value: 'pal', label: 'AltStore PAL', icon: Store01Icon },
  { value: 'classic', label: 'AltStore Classic', icon: Download01Icon }
] as const

/** The phone pill. */
export const Default: Story = {
  render: () => {
    const [value, setValue] = React.useState<'system' | 'light' | 'dark'>('system')

    return (
      <div className='max-w-xs'>
        <Segmented label='Appearance' value={value} onValueChange={setValue} options={APPEARANCE} />
      </div>
    )
  }
}

/** Icons before the words, and more segments than a phone has room for: the control scrolls to the screen's edge. */
export const WithIcons: Story = {
  render: () => {
    const [value, setValue] = React.useState<'all' | 'pal' | 'classic'>('all')

    return <Segmented label='Store' value={value} onValueChange={setValue} options={STORES} />
  }
}

/** In a sheet or a dialog, which is glass already: a solid track, and no bleed past the panel's padding. */
export const OnAPanel: Story = {
  render: () => {
    const [value, setValue] = React.useState<'system' | 'light' | 'dark'>('system')

    return (
      <div className='max-w-xs rounded-4xl bg-popover p-5'>
        <Segmented label='Appearance' value={value} onValueChange={setValue} options={APPEARANCE} surface='panel' />
      </div>
    )
  }
}
