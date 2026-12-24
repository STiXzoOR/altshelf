'use client'

import type { MouseEvent } from 'react'
import { ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@altshelf/ui/components/icon'
import { IntentLink } from '@/components/storefront/intent-link'

/** Where Back goes when there is no page of ours to go back to, and what it is called. */
export interface BackTarget {
  href: string
  label: string
}

/**
 * Back, as a link to the page above.
 *
 * A reader who came from another page of the site goes back to it, scrolled where they left it. One who arrived from
 * outside follows the link instead, because their previous page is not ours; `navigation.canGoBack` counts only entries
 * of this site, and a browser without it follows the link too.
 */
interface BackLinkProps extends BackTarget {
  /**
   * Say the label beside the arrow, for a page whose way back is not in a title or a bar. It then goes where it says,
   * whatever page the reader came from.
   */
  isNamed?: boolean
  className?: string | undefined
}

interface HistoryAware {
  navigation?: { canGoBack: boolean }
}

function goBack(event: MouseEvent<HTMLAnchorElement>): void {
  const isPlain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
  if (isPlain && (globalThis as HistoryAware).navigation?.canGoBack === true) {
    event.preventDefault()
    globalThis.history.back()
  }
}

export function BackLink(props: BackLinkProps) {
  return (
    <IntentLink
      data-slot='back-link'
      href={props.href}
      transitionTypes={['back']}
      aria-label={props.isNamed === true ? undefined : props.label}
      onClick={props.isNamed === true ? undefined : goBack}
      className={props.className}
    >
      <Icon icon={ArrowLeft01Icon} size={22} strokeWidth={2.4} />
      {props.isNamed === true ? props.label : null}
    </IntentLink>
  )
}
