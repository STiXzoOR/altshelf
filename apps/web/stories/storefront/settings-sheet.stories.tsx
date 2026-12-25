import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, screen, userEvent, waitFor, within } from 'storybook/test'
import { SettingsRow, SettingsSheet } from '@/components/storefront/settings-sheet'
import { LANGUAGES } from '@/i18n/routing'

/**
 * Everything a reader can set: a sheet from the foot of a phone, a dialog elsewhere. Its row is
 * the one in the store picker.
 */
const meta: Meta<typeof SettingsSheet> = {
  title: 'Storefront/Settings sheet',
  component: SettingsSheet,
  parameters: { layout: 'fullscreen' },
  args: {
    trigger: <SettingsRow label='Open settings' />,
    words: {
      title: 'Settings',
      close: 'Close',
      appearance: 'Appearance',
      language: 'Language',
      store: 'Store',
      sensitive: 'Sensitive content',
      sensitiveBlur: 'Blur',
      sensitiveShow: 'Show',
      notices: 'Notices',
      noticesReset: 'Show dismissed notices again',
      about: 'About'
    },
    appearance: [
      { value: 'system', label: 'System' },
      { value: 'light', label: 'Light' },
      { value: 'dark', label: 'Dark' }
    ],
    locales: LANGUAGES.map((language) => ({
      label: language.name,
      href: '/',
      locale: language.locale,
      current: language.locale === 'en-GB'
    })),
    store: <span className='text-body'>Every store</span>,
    links: [
      { label: 'About AltShelf', href: '/about' },
      { label: 'GitHub', href: 'https://example.invalid', external: true }
    ]
  },
  decorators: [
    (Story) => (
      <div className='flex h-dvh items-start justify-end p-6'>
        <Story />
      </div>
    )
  ]
}

export default meta
type Story = StoryObj<typeof SettingsSheet>

export const Closed: Story = {}

export const Open: Story = {
  play: async (context) => {
    await userEvent.click(within(context.canvasElement).getByRole('button', { name: 'Open settings' }))
    const sheet = await screen.findByRole('dialog', { name: context.args.words.title })
    // It is there before it has faded in.
    await waitFor(() => expect(sheet).toBeVisible())
  }
}

/** At 390 with touch the same sheet rises from the foot. */
export const OnAPhone: Story = { ...Open, globals: { viewport: { value: 'phone', isRotated: false } } }

export const InGermanWords: Story = {
  ...Open,
  args: {
    words: {
      title: 'Einstellungen',
      close: 'Schließen',
      appearance: 'Darstellung',
      language: 'Sprache',
      store: 'Store',
      sensitive: 'Sensible Inhalte',
      sensitiveBlur: 'Unscharf',
      sensitiveShow: 'Zeigen',
      notices: 'Hinweise',
      noticesReset: 'Ausgeblendete Hinweise wieder zeigen',
      about: 'Über'
    }
  }
}
