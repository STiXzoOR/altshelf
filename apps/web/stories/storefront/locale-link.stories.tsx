import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { LocaleLink } from '@/components/storefront/locale-link'

/** This page in another language. It looks like whatever holds it: a row in the settings, a word in the footer. */
const meta: Meta<typeof LocaleLink> = {
  title: 'Storefront/Locale link',
  component: LocaleLink,
  args: { href: '/sources', locale: 'de', children: 'Deutsch' }
}

export default meta
type Story = StoryObj<typeof LocaleLink>

export const Default: Story = {}
