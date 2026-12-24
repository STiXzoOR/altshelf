'use client'

import { useTranslations } from 'next-intl'
import { AppearanceControl, SettingsGroup, SettingsRow } from '@/components/storefront/settings-sheet'
import type { StoreFilter } from '@/hooks/use-store'
import { Settings } from '@/modules/shell/settings'
import { StoreChoice } from '@/modules/shell/store-choice'
import { useAppearanceOptions } from '@/modules/shell/use-appearance-options'

interface StorePillProps {
  /** The store the page was rendered for, so the server's markup already says it. */
  known?: StoreFilter | undefined
}

/**
 * The store pill at the end of a page's title, on a phone and an iPad, which have no sidebar on screen to switch in.
 *
 * It is their one way to everything a reader sets (the plan's amendment 39): the sheet it opens has the stores, the
 * appearance, a row for the rest, and a line for a reader who has never installed an app this way.
 */
export function StorePill(props: StorePillProps) {
  const t = useTranslations('settings')
  const guide = useTranslations('guide')

  return (
    <StoreChoice
      tone='glass'
      known={props.known}
      help={{ lead: t('guideLead'), label: guide('title'), href: '/guide' }}
    >
      <SettingsGroup title={t('appearanceLabel')}>
        <AppearanceControl label={t('appearanceLabel')} options={useAppearanceOptions()} />
      </SettingsGroup>
      <Settings trigger={<SettingsRow label={t('title')} />} />
    </StoreChoice>
  )
}
