'use client'

import * as React from 'react'
import { useLocale } from 'next-intl'
import { routing } from '@/i18n/routing'
import { tell } from '@/modules/shell/kept-pages'
import { chosenLanguage, recordLanguage } from '@/modules/shell/language-memory'

const languageOf = (tag: string): string | undefined => tag.split('-')[0]

/**
 * The language the site has for a reader, as `proxy.ts` finds it: the one they chose, or else the first of the browser's
 * that we have. Not the page's, which can be another's: a link somebody sent them.
 */
export function readersLanguage(languages: readonly string[]): string {
  const asked = languages.flatMap(
    (tag) => routing.locales.find((locale) => languageOf(locale) === languageOf(tag)) ?? []
  )

  return chosenLanguage() ?? asked[0] ?? routing.defaultLocale
}

/** Tells the service worker, which reads no cookie, for the addresses that name no language (`lib/worker/language.ts`). */
export function TellLanguage() {
  // Another once the reader has chosen it.
  const locale = useLocale()

  React.useEffect(() => {
    recordLanguage()
    tell({ type: 'LANGUAGE', language: readersLanguage(navigator.languages) })
  }, [locale])

  return null
}
