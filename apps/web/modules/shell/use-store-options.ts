'use client'

import { useTranslations } from 'next-intl'
import { type StoreOption, storeOptions } from '@/modules/shell/store-options'

/**
 * The stores in the reader's words, as every switcher lists them.
 *
 * Each reads after "for", in the sidebar's lockup and in Today's chip, so the first is "every store" and not "All".
 */
export function useStoreOptions(): readonly StoreOption[] {
  const t = useTranslations('settings')

  return storeOptions({
    all: t('storeAny'),
    pal: t('storePal'),
    classic: t('storeClassic'),
    sidestore: t('storeSidestore'),
    feather: t('storeFeather'),
    livecontainer: t('storeLivecontainer')
  })
}
