'use client'

import { useTranslations } from 'next-intl'
import { STORE_WORD_KEYS, type StoreOption, storeOptions } from '@/modules/shell/store-options'

/** The stores in the reader's words, as every switcher lists them. */
export function useStoreOptions(): readonly StoreOption[] {
  const t = useTranslations('settings')

  return storeOptions(
    {
      all: t(STORE_WORD_KEYS.all),
      pal: t(STORE_WORD_KEYS.pal),
      classic: t(STORE_WORD_KEYS.classic),
      sidestore: t(STORE_WORD_KEYS.sidestore),
      feather: t(STORE_WORD_KEYS.feather),
      livecontainer: t(STORE_WORD_KEYS.livecontainer)
    },
    t('storeAny')
  )
}
