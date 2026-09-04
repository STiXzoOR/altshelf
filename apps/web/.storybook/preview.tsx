import { NextIntlClientProvider } from 'next-intl'
import { withThemeByClassName } from '@storybook/addon-themes'
import type { Preview } from '@storybook/nextjs-vite'
import { FORMATS } from '../i18n/formats.ts'
import { routing } from '../i18n/routing.ts'
import messages from '../messages/en-GB.json' with { type: 'json' }
import '@altshelf/ui/styles/globals.css'

const preview: Preview = {
  parameters: {
    layout: 'centered',
    a11y: { test: 'error' }
  },
  decorators: [
    withThemeByClassName({ themes: { light: '', dark: 'dark' }, defaultTheme: 'light' }),
    // A component takes its words as props, but the locale-aware `Link` reads the current locale from context and
    // every storefront component renders one. Without this a story renders an error rather than a card.
    (Story) => (
      <NextIntlClientProvider locale={routing.defaultLocale} messages={messages} formats={FORMATS} timeZone='UTC'>
        <Story />
      </NextIntlClientProvider>
    )
  ]
}

export default preview
