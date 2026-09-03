'use client'

import * as React from 'react'
import { Segmented, type SegmentedOption } from '@/components/storefront/segmented'
import { type StoreFilter, useStore } from '@/hooks/use-store'

/**
 * Which client's apps the reader wants to see.
 *
 * It writes two things and nothing else: the preference, so the next page opens on the same choice, and
 * `html[data-store]`, so a row can hide itself in CSS. The second is what keeps the filtering out of JavaScript —
 * a list of two hundred rows filtered by re-rendering is a list that stutters on a phone, and the stylesheet does
 * the same job with no work per row at all.
 */
interface StoreSwitchProps {
  /** What the group chooses between, for a reader. */
  label: string
  options: readonly SegmentedOption<StoreFilter>[]
  variant?: 'segmented' | 'rows' | undefined
  className?: string | undefined
}

export function StoreSwitch(props: StoreSwitchProps) {
  const [store, setStore] = useStore()

  React.useEffect(() => {
    document.documentElement.dataset.store = store
  }, [store])

  return (
    <Segmented
      label={props.label}
      value={store}
      onValueChange={setStore}
      options={props.options}
      variant={props.variant}
      className={props.className}
    />
  )
}
