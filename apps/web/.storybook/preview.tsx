import { withThemeByClassName } from '@storybook/addon-themes'
import type { Preview } from '@storybook/nextjs-vite'
import '@altshelf/ui/styles/globals.css'

const preview: Preview = {
  parameters: {
    layout: 'centered',
    a11y: { test: 'error' }
  },
  decorators: [withThemeByClassName({ themes: { light: '', dark: 'dark' }, defaultTheme: 'light' })]
}

export default preview
