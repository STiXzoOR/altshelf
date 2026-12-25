'use client'

import type * as React from 'react'
import { useTranslations } from 'next-intl'
import { StorePicker, StorePickerButton, type StorePickerHelp } from '@/components/storefront/store-picker'
import { type StoreFilter, useStore } from '@/hooks/use-store'
import { STORE_LINE_KEYS } from '@/modules/shell/store-options'
import { useStoreOptions } from '@/modules/shell/use-store-options'

interface StoreChoiceProps {
  /** `glass`, the pill at the end of a title. `plain`, a row in the settings. */
  tone: 'glass' | 'plain'
  /** The store the page was rendered for, where the caller knows it, so the server's markup already says it. */
  known?: StoreFilter | undefined
  /** What the picker has under the stores. */
  children?: React.ReactNode
  /** The picker's last line. */
  help?: StorePickerHelp | undefined
}

/** The store picker in the reader's words, behind a button that says which store is chosen. */
export function StoreChoice(props: StoreChoiceProps) {
  const t = useTranslations('settings')
  const clients = useTranslations('app')
  const options = useStoreOptions()
  const [store] = useStore(props.known)
  const chosen = options.find((option) => option.value === store)

  if (chosen === undefined) {
    throw new Error(`no words for the store ${store}`)
  }

  return (
    <StorePicker
      trigger={<StorePickerButton label={t('storeLabel')} option={chosen} tone={props.tone} />}
      title={t('storePickerTitle')}
      closeLabel={t('close')}
      options={options}
      names={{
        all: t('storeAll'),
        pal: clients('clientPal'),
        classic: clients('clientClassic'),
        sidestore: clients('clientSidestore'),
        feather: clients('clientFeather'),
        livecontainer: clients('clientLivecontainer')
      }}
      lines={{
        all: t(STORE_LINE_KEYS.all),
        pal: t(STORE_LINE_KEYS.pal),
        classic: t(STORE_LINE_KEYS.classic),
        sidestore: t(STORE_LINE_KEYS.sidestore),
        feather: t(STORE_LINE_KEYS.feather),
        livecontainer: t(STORE_LINE_KEYS.livecontainer)
      }}
      note={t('storePickerNote')}
      help={props.help}
    >
      {props.children}
    </StorePicker>
  )
}
