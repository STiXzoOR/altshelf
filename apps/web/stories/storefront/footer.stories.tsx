import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Footer } from '@/components/storefront/footer'

/** Desktop only — a phone gets the settings sheet instead. Below `lg` this renders nothing at all. */
const meta: Meta<typeof Footer> = {
  title: 'Storefront/Footer',
  component: Footer,
  parameters: { layout: 'fullscreen' },
  args: {
    note: 'AltStore PAL installs notarized apps in the EU, Japan and Brazil. AltStore Classic and SideStore sideload apps everywhere.',
    linkHref: 'https://example.invalid',
    linkLabel: 'GitHub'
  }
}

export default meta
type Story = StoryObj<typeof Footer>

export const Default: Story = {}

export const WithoutAWebsite: Story = {
  render: () => <Footer note='AltStore Classic and SideStore sideload apps everywhere.' />
}
