'use client'

import { useTranslations } from 'next-intl'
import type { SegmentedOption } from '@/components/storefront/segmented'
import type { Appearance } from '@/components/storefront/settings-sheet'

/** The appearances in the reader's words, for the two sheets that offer them. */
export function useAppearanceOptions(): readonly SegmentedOption<Appearance>[] {
  const t = useTranslations('settings')

  return [
    { value: 'system', label: t('appearanceSystem') },
    { value: 'light', label: t('appearanceLight') },
    { value: 'dark', label: t('appearanceDark') }
  ]
}
