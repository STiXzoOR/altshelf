import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { SearchField } from '@/components/storefront/search-field'

const meta: Meta<typeof SearchField> = {
  title: 'Storefront/Search field',
  component: SearchField,
  args: {
    label: 'Search apps and sources',
    placeholder: 'Apps and sources',
    action: '/apps',
    surface: 'glass'
  }
}

export default meta
type Story = StoryObj<typeof SearchField>

export const Glass: Story = {}

/** In the sidebar, which is glass already. */
export const Plain: Story = { args: { surface: 'plain', label: 'Search apps', placeholder: 'Search' } }

export const WithWords: Story = { args: { defaultValue: 'delta' } }
