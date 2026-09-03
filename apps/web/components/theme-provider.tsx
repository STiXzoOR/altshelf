'use client'

import type * as React from 'react'
import { ThemeProvider as NextThemesProvider } from 'next-themes'

/**
 * `attribute` and `storageKey` are written down rather than left to next-themes' defaults, because §7.3 fixes both
 * and neither fails loudly. The token stylesheet's `dark` variant keys off the class, so a different attribute
 * makes the whole dark scheme stop applying; a different key forgets every reader's choice at once.
 */
export function ThemeProvider({ children, ...props }: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute='class'
      storageKey='theme'
      defaultTheme='system'
      enableSystem
      disableTransitionOnChange
      {...props}
    >
      {children}
    </NextThemesProvider>
  )
}
