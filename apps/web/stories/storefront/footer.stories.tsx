import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Footer } from '@/components/storefront/footer'
import { LANGUAGES } from '@/i18n/routing'

/**
 * `apps.apple.com`'s footer: the locale row, the small print, the links. From `sm` — a phone gets the settings sheet
 * instead, and below `sm` this renders nothing at all.
 */
const meta: Meta<typeof Footer> = {
  title: 'Storefront/Footer',
  component: Footer,
  parameters: { layout: 'fullscreen' },
  args: {
    note: 'AltShelf lists what third-party sources publish. Every download comes from the publisher.',
    localesLabel: 'Language',
    locales: LANGUAGES.map((language) => ({
      label: language.name,
      href: '/',
      locale: language.locale,
      current: language.locale === 'en-GB'
    })),
    linksLabel: 'More',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Submit a source', href: '/submit' },
      { label: 'GitHub', href: 'https://example.invalid', external: true }
    ]
  }
}

export default meta
type Story = StoryObj<typeof Footer>

export const Default: Story = {}

/** One line and nothing else: a deployment with one locale and no links yet. */
export const NoteOnly: Story = {
  render: () => <Footer note='AltStore Classic and SideStore sideload apps everywhere.' />
}
