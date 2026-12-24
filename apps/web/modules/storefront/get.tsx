'use client'

import type * as React from 'react'
import { useTranslations } from 'next-intl'
import { GetFlowProvider } from '@/components/storefront/get-flow'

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

  return (
    <GetFlowProvider
      engine={loadEngine}
      loadsWhenIdle={props.loadsWhenIdle === true}
      words={{
        title: (target) => t(target.kind === 'app' ? 'title' : 'addTitle', { name: target.name }),
        failed: t('failed')
      }}
    >
      {props.children}
    </GetFlowProvider>
  )
}
