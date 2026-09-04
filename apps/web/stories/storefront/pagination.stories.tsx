import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Pagination } from '@/components/storefront/pagination'

/** Previous, next and the count, as links, for the directory's twelve pages. */
const meta: Meta<typeof Pagination> = {
  title: 'Storefront/Pagination',
  component: Pagination,
  parameters: { layout: 'padded' },
  args: {
    label: 'Pages',
    page: 2,
    total: 12,
    hrefFor: (page: number) => `/sources?page=${page}`,
    previousLabel: 'Previous',
    nextLabel: 'Next',
    countLabel: 'Page 2 of 12'
  }
}

export default meta
type Story = StoryObj<typeof Pagination>

export const Default: Story = {}

export const FirstPage: Story = { args: { page: 1, countLabel: 'Page 1 of 12' } }

export const LastPage: Story = { args: { page: 12, countLabel: 'Page 12 of 12' } }
