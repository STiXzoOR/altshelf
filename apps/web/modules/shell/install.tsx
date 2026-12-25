'use client'

import * as React from 'react'
import { whenIdle } from '@/lib/when-idle'
import type { InstallRowProps } from '@/modules/shell/install-row'

/**
 * Add to Home Screen (redesign §7.4). No page has it in its first load: which way there is depends on the browser, so the
 * server draws nothing, and the row comes once the page is idle.
 */
export function Install(props: InstallRowProps) {
  const [Row, setRow] = React.useState<React.ComponentType<InstallRowProps>>()

  React.useEffect(
    () =>
      whenIdle(() => {
        // Without a network there is none, and nothing says so: nobody has asked for it.
        void import('@/modules/shell/install-row').then(
          (loaded) => setRow(() => loaded.InstallRow),
          () => undefined
        )
      }),
    []
  )

  return Row === undefined ? null : <Row {...props} />
}
