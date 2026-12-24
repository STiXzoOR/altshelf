'use client'

import { Share01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { useCopy } from '@/hooks/use-copy'
import { useShare } from '@/hooks/use-share'
import { confirmCopy } from '@/lib/confirm-copy'

/**
 * Share, on a hero and beside a title (§19.6).
 *
 * The platform's share sheet where there is one — phones, Safari — and the clipboard where there is not, with a toast to
 * say the link went somewhere. `use-share` and `use-copy` own the two capabilities; this decides which to reach for.
 *
 * On a page the word is `sr-only` below `lg`, where a phone has room for an icon and not for a second pill of text. On a
 * header it is a round button of clear glass at every width, 44px on a phone and an iPad. The accessible name is the
 * same everywhere.
 */
interface ShareButtonProps {
  url: string
  /** What the share sheet calls the thing. */
  title: string
  /** The control's words. */
  label: string
  /** What the toast says once the link is on the clipboard. */
  copiedLabel: string
  /** `tint` on a header, where the button is clear glass; `outline` on the page. */
  tone?: 'tint' | 'outline'
  className?: string | undefined
}

export function ShareButton(props: ShareButtonProps) {
  const isOnHeader = props.tone === 'tint'
  const sharing = useShare()
  const clipboard = useCopy()

  async function share(): Promise<void> {
    if (sharing.supported) {
      await sharing.share({ title: props.title, url: props.url })
      return
    }
    if (await clipboard.copy(props.url)) {
      await confirmCopy(props.copiedLabel)
    }
  }

  return (
    <Button
      data-slot='share-button'
      variant={isOnHeader ? 'glass' : 'outline'}
      size={isOnHeader ? 'icon' : 'sm'}
      onClick={() => void share()}
      className={cn(isOnHeader && 'relative size-11 after:absolute after:-inset-0.5 desktop:size-10', props.className)}
    >
      <Icon icon={Share01Icon} size={isOnHeader ? 20 : 16} strokeWidth={2} />
      <span data-slot='share-button-label' className={cn('sr-only', !isOnHeader && 'lg:not-sr-only')}>
        {props.label}
      </span>
    </Button>
  )
}
