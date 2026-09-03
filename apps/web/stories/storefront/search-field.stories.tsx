import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { SearchField } from '@/components/storefront/search-field'

/**
 * `type="search"`, so it gets the role, the clear affordance and the right keyboard on a phone. The base
 * stylesheet holds every input at `max(16px, 1rem)`, because anything smaller makes iOS Safari zoom on focus.
 */
const meta: Meta<typeof SearchField> = {
  title: 'Storefront/Search field',
  component: SearchField,
  parameters: { layout: 'padded' },
  args: { label: 'Search apps', onSearch: () => undefined },
  decorators: [
    (Story) => (
      <div className='max-w-md'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof SearchField>

export const Default: Story = {}

export const WithAPlaceholder: Story = { args: { placeholder: 'Delta, Clip, DolphiniOS…' } }
