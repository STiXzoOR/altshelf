import type { Metadata } from 'next'
import { buttonVariants } from '@altshelf/ui/components/button'
import { cn } from '@altshelf/ui/lib/utils'
import { ThemeProvider } from '@/components/theme-provider'
import { PreferenceScript } from '@/modules/shell/preference-script'
import { SENSITIVE_MODES, STORE_FILTERS } from '@/modules/shell/preferences'
import '../styles/globals.css'

export const metadata: Metadata = {
  title: { default: 'AltShelf', template: '%s · AltShelf' },
  description: 'Every AltStore source, on one shelf.'
}

export default function RootLayout(props: LayoutProps<'/'>) {
  return (
    // The defaults are served rather than left for the script to add. `Sensitive` blurs on `data-nsfw=blur` being
    // present, so an absent attribute is unblurred artwork — which is what a reader with JavaScript off would get
    // if this waited. The script narrows a stored preference from here; it never has to establish the safe answer.
    //
    // `suppressHydrationWarning` because that script and next-themes both write to this element before React sees
    // it. It covers this element's own attributes and nothing below it.
    <html
      lang='en'
      suppressHydrationWarning
      className='antialiased'
      data-store={STORE_FILTERS[0]}
      data-nsfw={SENSITIVE_MODES[0]}
    >
      <head>
        <PreferenceScript />
      </head>
      <body>
        {/* First in the document, so a keyboard reader reaches it before the navigation rather than through it. */}
        <a
          data-slot='skip-link'
          href='#main'
          className={cn(
            buttonVariants({ size: 'sm' }),
            'sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-4 focus-visible:left-4 focus-visible:z-50'
          )}
        >
          Skip to content
        </a>
        <ThemeProvider>{props.children}</ThemeProvider>
      </body>
    </html>
  )
}
