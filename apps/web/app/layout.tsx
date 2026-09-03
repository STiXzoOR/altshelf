import type { Metadata } from 'next'
import { ThemeProvider } from '@/components/theme-provider'
import '@altshelf/ui/styles/globals.css'

export const metadata: Metadata = {
  title: { default: 'AltShelf', template: '%s · AltShelf' },
  description: 'Every AltStore source, on one shelf.'
}

export default function RootLayout(props: LayoutProps<'/'>) {
  return (
    <html lang='en' suppressHydrationWarning className='antialiased'>
      <body>
        <ThemeProvider>{props.children}</ThemeProvider>
      </body>
    </html>
  )
}
