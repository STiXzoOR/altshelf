'use client'

import type * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { SettingsButton, SettingsSheet } from '@/components/storefront/settings-sheet'
import { StoreMenu } from '@/components/storefront/store-menu'
import { LOCALE_NAMES } from '@/i18n/names'
import { usePathname } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'
import { useStoreOptions } from '@/modules/shell/use-store-options'
import { REPOSITORY } from '@/modules/storefront/report'

interface SettingsProps {
  /** What opens the sheet. The round button for the end of a title, unless the caller has its own. */
  trigger?: React.ReactElement
}

/** The settings sheet in the reader's words, for wherever it is opened from: Today's title, or the sidebar's foot. */
export function Settings(props: SettingsProps) {
  const t = useTranslations('settings')
  const about = useTranslations('about')
  const locale = useLocale()
  const pathname = usePathname()
  const stores = useStoreOptions()

  return (
    <SettingsSheet
      trigger={props.trigger ?? <SettingsButton label={t('open')} />}
      words={{
        title: t('title'),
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
      appearance={[
        { value: 'system', label: t('appearanceSystem') },
        { value: 'light', label: t('appearanceLight') },
        { value: 'dark', label: t('appearanceDark') }
      ]}
      locales={routing.locales.map((code) => ({
        label: LOCALE_NAMES[code],
        href: pathname,
        locale: code,
        current: code === locale
      }))}
      store={<StoreMenu label={t('storeLabel')} connective={t('storeConnective')} options={stores} />}
      links={[
        { label: about('title'), href: '/about' },
        { label: t('github'), href: REPOSITORY, external: true }
      ]}
    />
  )
}
