'use client'

import * as React from 'react'
import { createNavigation } from 'next-intl/navigation'
import { askFor, forgetComing, isAskedFor } from '@/modules/shell/coming-page'
import { routing } from './routing.ts'

/**
 * Every way to another page, which says so first (`coming-page.ts`).
 *
 * A page that is on its way is asked for once, and the last press wins. Both need to know of every press, so it is said
 * here and not where a link is drawn: one that forgot to would leave the reader with the page they asked for before.
 */
const navigation = createNavigation(routing)

type LinkProps = React.ComponentProps<typeof navigation.Link>

export function AskingLink(props: LinkProps) {
  return (
    <navigation.Link
      {...props}
      onClick={(event) => {
        const href = String(props.href)
        const isWaiting = isAskedFor(href)
        props.onClick?.(event)
        const isForAnotherTab = event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
        if (event.defaultPrevented || isForAnotherTab) {
          return
        }
        if (isWaiting) {
          event.preventDefault()
        } else if (!isAskedFor(href)) {
          askFor(href, event.currentTarget.href)
        }
      }}
    />
  )
}

type Router = ReturnType<typeof navigation.useRouter>

export function useAskingRouter(): Router {
  const router = navigation.useRouter()

  return React.useMemo(
    () => ({
      ...router,
      push: (...options: Parameters<Router['push']>) => {
        forgetComing()
        router.push(...options)
      },
      replace: (...options: Parameters<Router['replace']>) => {
        forgetComing()
        router.replace(...options)
      }
    }),
    [router]
  )
}
