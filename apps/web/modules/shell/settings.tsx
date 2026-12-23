'use client'

import type * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { SettingsSheet } from '@/components/storefront/settings-sheet'
import { LOCALE_NAMES } from '@/i18n/names'
import { usePathname } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'
import { StoreChoice } from '@/modules/shell/store-choice'
import { useAppearanceOptions } from '@/modules/shell/use-appearance-options'
import { REPOSITORY } from '@/modules/storefront/report'

interface SettingsProps {
  /** What opens the sheet: a row of the sidebar, or of the store picker. */
  trigger: React.ReactElement
}

/** The settings sheet in the reader's words, for wherever it is opened from: the store picker, or the sidebar's foot. */
export function Settings(props: SettingsProps) {
  const t = useTranslations('settings')
  const about = useTranslations('about')
  const locale = useLocale()
  const pathname = usePathname()
  const appearance = useAppearanceOptions()

  return (
    <SettingsSheet
      trigger={props.trigger}
      words={{
        title: t('title'),
        close: t('close'),
        appearance: t('appearanceLabel'),
        language: t('language'),
        store: t('storeLabel'),
        sensitive: t('sensitiveLabel'),
        sensitiveBlur: t('sensitiveBlur'),
        sensitiveShow: t('sensitiveShow'),
        notices: t('noticesLabel'),
        noticesReset: t('noticesReset'),
        about: t('about')
      }}
      appearance={appearance}
      locales={routing.locales.map((code) => ({
        label: LOCALE_NAMES[code],
        href: pathname,
        locale: code,
        current: code === locale
      }))}
      store={<StoreChoice tone='plain' />}
      links={[
        { label: about('title'), href: '/about' },
        { label: t('github'), href: REPOSITORY, external: true }
      ]}
    />
  )
}
