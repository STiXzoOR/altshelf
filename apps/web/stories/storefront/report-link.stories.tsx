import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { ReportLink } from '@/components/storefront/report-link'

/** A link, because it goes somewhere. A button would promise that something happens here. */
const meta: Meta<typeof ReportLink> = {
  title: 'Storefront/Report link',
  component: ReportLink,
  args: { href: 'https://example.invalid/report', label: 'Report this source' }
}

export default meta
type Story = StoryObj<typeof ReportLink>

export const Default: Story = {}
