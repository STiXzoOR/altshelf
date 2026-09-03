import * as React from 'react'
import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { FilterBar } from '@/components/storefront/filter-bar'

/**
 * The count is `aria-live`: filtering a list is otherwise silent, and a reader has pressed a control that appears
 * to do nothing at all.
 */
const meta: Meta<typeof FilterBar> = {
  title: 'Storefront/Filter bar',
  component: FilterBar,
  parameters: { layout: 'padded' }
}

export default meta
type Story = StoryObj<typeof FilterBar>

const OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'games', label: 'Games' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'entertainment', label: 'Entertainment' },
  { value: 'developer-tools', label: 'Developer tools' }
]

export const Default: Story = {
  render: () => {
    const [value, setValue] = React.useState('all')
    // The page pluralises, because "1 apps" is what a bare count and a hard-coded noun produce.
    const count: number = value === 'all' ? 42 : 7

    return (
      <FilterBar
        label='Category'
        options={OPTIONS}
        value={value}
        onValueChange={setValue}
        resultLabel={count === 1 ? '1 app' : `${count} apps`}
      />
    )
  }
}
