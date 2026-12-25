'use client'

import type * as React from 'react'
import { useTranslations } from 'next-intl'
import { homeOf } from '@altshelf/constants/stores'
import { GetFlowProvider } from '@/components/storefront/get-flow'
import { STORE_NAME_KEYS } from '@/modules/shell/store-names'
import '@/modules/shell/on-every-page'

const loadEngine = async () => (await import('@/modules/storefront/get-panel')).getEngine

interface GetProps {
  /** Brings the panel once the page is idle, so that the first press opens it whole. */
  loadsWhenIdle?: boolean | undefined
  children: React.ReactNode
}

/**
 * The page's one Get flow, in the reader's language.
 *
 * Its words are made here and not by the layout: most of them are said with a name in them, and a function does not cross
 * from the server.
 */
export function Get(props: GetProps) {
  const t = useTranslations('get')
  const names = useTranslations('app')

  return (
    <GetFlowProvider
      engine={loadEngine}
      loadsWhenIdle={props.loadsWhenIdle === true}
      words={{
        title: (target) => t(target.kind === 'app' ? 'title' : 'addTitle', { name: target.name }),
        offline: (action) => t('unavailableOffline', { action }),
        failed: t('failed'),
        opening: (id) => {
          const store = names(STORE_NAME_KEYS[id])
          return {
            title: t('opening', { store }),
            question: t('didntOpen'),
            help: t('getStore', { store }),
            home: homeOf(id)
          }
        }
      }}
    >
      {props.children}
    </GetFlowProvider>
  )
}
