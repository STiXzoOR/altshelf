'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { ArrowRight01Icon, PlusSignSquareIcon } from '@hugeicons/core-free-icons'
import { Icon } from '@altshelf/ui/components/icon'
import { useInstallPrompt } from '@altshelf/ui/hooks/use-install-prompt'
import { cn } from '@altshelf/ui/lib/utils'
import { sayFailed } from '@/lib/say-failed'
import {
  countVisit,
  hasWebAppSwitch,
  type InstallGuide,
  installGuideOf,
  type InstallPath,
  installPathOf,
  markOffered,
  shouldOfferInstall,
  wasOffered
} from '@/modules/shell/install-offer'
import type { InstallPanelProps, InstallPlace } from '@/modules/shell/install-panel'
import { isBusy } from '@/modules/shell/quiet'

/** How long nobody has scrolled. This file comes when the page is idle. */
export const OFFER_AFTER_MS = 4000

const never = () => () => {}
const readGuide = () => installGuideOf({ userAgent: navigator.userAgent, touchPoints: navigator.maxTouchPoints })
const readStandalone = () => window.matchMedia('(display-mode: standalone)').matches
const isTelephone = () => navigator.userAgent.includes('Android')

interface InstallWay {
  path: InstallPath
  guide: InstallGuide | undefined
  place: InstallPlace
}

/** How this browser installs the site. Nothing on the server, whose markup is every reader's. */
function useInstallWay(): InstallWay {
  const canInstall = useInstallPrompt().canInstall
  const guide = React.useSyncExternalStore(never, readGuide, () => undefined)
  const standalone = React.useSyncExternalStore(never, readStandalone, () => false)
  const path = installPathOf({ canInstall, hasGuide: guide !== undefined, standalone })

  if (path === 'prompt') {
    return { path, guide: undefined, place: isTelephone() ? 'home' : 'computer' }
  }
  return { path, guide, place: guide === 'dock' ? 'dock' : 'home' }
}

type Panel = React.ComponentType<InstallPanelProps>

/** The sheet, which no page has in its first load. It keeps the way it was opened with, which a press on it changes. */
function useInstallPanel() {
  const [panel, setPanel] = React.useState<{ Panel: Panel; way: InstallWay }>()
  const [open, setOpen] = React.useState(false)

  async function show(way: InstallWay, mayStill: () => boolean = () => true): Promise<void> {
    const loaded = await import('@/modules/shell/install-panel')
    if (mayStill()) {
      markOffered()
      setPanel({ Panel: loaded.InstallPanel, way })
      setOpen(true)
    }
  }

  const element =
    panel === undefined ? null : (
      <panel.Panel
        open={open}
        onOpenChange={setOpen}
        place={panel.way.place}
        guide={panel.way.guide}
        hasSwitch={hasWebAppSwitch(navigator.userAgent)}
      />
    )

  return { element, show }
}

export interface InstallRowProps {
  /** Offers it once by itself, too: on Today alone. */
  isOffered?: boolean | undefined
  className?: string | undefined
}

/**
 * The way to the steps, for a reader who looks for them. Nothing where there is no way.
 *
 * With `isOffered` the sheet also opens by itself, once: from the second visit, when the page is idle and neither it nor a
 * shelf on it has been scrolled for a few seconds. It gives way to anything open, a Get on its way and a field in use. It
 * is then not made, and the next visit to Today tries again.
 */
export function InstallRow(props: InstallRowProps) {
  const t = useTranslations('pwa')
  const get = useTranslations('get')
  const way = useInstallWay()
  const panel = useInstallPanel()
  const isOffered = props.isOffered === true
  const offer = React.useEffectEvent((mayStill: () => boolean) => {
    // Without a network the sheet does not come, and the offer is still to be made.
    void panel.show(way, mayStill).catch(() => undefined)
  })

  React.useEffect(() => {
    if (!isOffered) {
      return undefined
    }
    const visits = countVisit()
    if (!shouldOfferInstall({ visits, offer: wasOffered() ? 'shown' : 'pending', path: way.path })) {
      return undefined
    }
    let isGone = false
    // Asked again once the sheet's file is here: a reader can have pressed something while it came.
    const isFree = () => !isGone && document.visibilityState === 'visible' && !isBusy() && !wasOffered()
    const wait = () => window.setTimeout(() => (isFree() ? offer(isFree) : undefined), OFFER_AFTER_MS)
    let timer = wait()
    const startAgain = () => {
      window.clearTimeout(timer)
      timer = wait()
    }
    // Captured, because a shelf's own scrolling does not reach the window by itself.
    window.addEventListener('scroll', startAgain, { capture: true, passive: true })

    return () => {
      isGone = true
      window.clearTimeout(timer)
      window.removeEventListener('scroll', startAgain, { capture: true })
    }
  }, [isOffered, way.path])

  return (
    <>
      {way.path === 'none' ? null : (
        <button
          type='button'
          data-slot='install-row'
          onClick={() => void panel.show(way).catch(() => sayFailed(get('failed')))}
          className={cn(
            'flex min-h-14 w-full items-center gap-3 rounded-3xl bg-card px-5 py-3 text-start text-title-3 font-semibold phone:text-body shadow-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
            props.className
          )}
        >
          <Icon icon={PlusSignSquareIcon} size={20} strokeWidth={2} className='text-primary' />
          <span className='min-w-0 grow'>{t('installRow', { place: way.place })}</span>
          <Icon icon={ArrowRight01Icon} size={16} strokeWidth={2.4} className='text-muted-foreground' />
        </button>
      )}
      {/* In its own place whatever becomes of the row: a press on the sheet can use the way up. */}
      {panel.element}
    </>
  )
}
