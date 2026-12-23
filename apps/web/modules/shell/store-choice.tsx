'use client'

import { useTranslations } from 'next-intl'
import { StorePicker, StorePickerButton } from '@/components/storefront/store-picker'
import { type StoreFilter, useStore } from '@/hooks/use-store'
import { STORE_LINE_KEYS } from '@/modules/shell/store-options'
import { useStoreOptions } from '@/modules/shell/use-store-options'

interface StoreChoiceProps {
  /** `chip`, under Today's title: "for every store ⌄". `row`, in the settings, under a heading that says Store. */
  as: 'chip' | 'row'
  /** The store the page was rendered for, where the caller knows it, so the server's markup already says it. */
  known?: StoreFilter
}

/** The store picker in the reader's words, behind a button that says which store is chosen. */
export function StoreChoice(props: StoreChoiceProps) {
  const t = useTranslations('settings')
  const options = useStoreOptions()
  const [store] = useStore(props.known)

  return (
    <StorePicker
      trigger={
        <StorePickerButton
          label={t('storeLabel')}
          connective={props.as === 'chip' ? t('storeConnective') : undefined}
          store={options.find((option) => option.value === store)?.label ?? t('storeAny')}
          tone={props.as === 'chip' ? 'glass' : 'plain'}
        />
      }
      title={t('storePickerTitle')}
      options={options}
      lines={{
        all: t(STORE_LINE_KEYS.all),
        pal: t(STORE_LINE_KEYS.pal),
        classic: t(STORE_LINE_KEYS.classic),
        sidestore: t(STORE_LINE_KEYS.sidestore),
        feather: t(STORE_LINE_KEYS.feather),
        livecontainer: t(STORE_LINE_KEYS.livecontainer)
      }}
      note={t('storePickerNote')}
    />
  )
}
