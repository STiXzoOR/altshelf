'use client'

import { useTranslations } from 'next-intl'
import {
  ArrowDown01Icon,
  Menu02Icon,
  MoreHorizontalIcon,
  PlusSignSquareIcon,
  Share03Icon,
  Tick02Icon
} from '@hugeicons/core-free-icons'
import { useInstallPrompt } from '@altshelf/ui/hooks/use-install-prompt'
import { InstallSheet, type InstallStep } from '@/components/storefront/install-sheet'
import type { InstallGuide } from '@/modules/shell/install-offer'

/** Where the site goes, which is what a reader calls it. */
export type InstallPlace = 'home' | 'dock' | 'computer'

export interface InstallPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  place: InstallPlace
  guide: InstallGuide | undefined
}

/** The sheet in the reader's words and for the reader's browser. It is loaded when it is opened. */
export function InstallPanel(props: InstallPanelProps) {
  const t = useTranslations('pwa')
  const common = useTranslations('hub')
  const prompt = useInstallPrompt()

  function stepsOf(guide: InstallGuide): readonly InstallStep[] {
    if (guide === 'dock') {
      return [
        { icon: Share03Icon, label: t('stepDockShare') },
        { icon: PlusSignSquareIcon, label: t('stepDockAdd') },
        { icon: Tick02Icon, label: t('stepDockConfirm') }
      ]
    }
    const share = {
      menu: { icon: Menu02Icon, label: t('stepMenu') },
      more: { icon: MoreHorizontalIcon, label: t('stepMenu') },
      share: { icon: Share03Icon, label: t('stepShare') },
      toolbar: { icon: Share03Icon, label: t('stepShareToolbar') }
    }[guide]

    return [
      share,
      { icon: ArrowDown01Icon, label: t('stepMore') },
      { icon: PlusSignSquareIcon, label: t('stepAdd') },
      // The switch for a web app came with iOS 26. Without it the reader gets a bookmark.
      { icon: Tick02Icon, label: guide === 'toolbar' ? t('stepConfirm') : t('stepConfirmApp') }
    ]
  }

  async function install(): Promise<void> {
    await prompt.promptInstall()
    props.onOpenChange(false)
  }

  return (
    <InstallSheet
      open={props.open}
      onOpenChange={props.onOpenChange}
      words={{
        title: t('installTitle', { place: props.place }),
        lede: t('installLede'),
        install: t('install'),
        notNow: t('notNow'),
        close: common('close')
      }}
      steps={props.guide === undefined ? undefined : stepsOf(props.guide)}
      onInstall={() => void install()}
    />
  )
}
