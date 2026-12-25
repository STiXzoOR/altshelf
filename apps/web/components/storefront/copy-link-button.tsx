'use client'

import { Link04Icon } from '@hugeicons/core-free-icons'
import { Button } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import { useCopy } from '@/hooks/use-copy'
import { confirmCopy } from '@/lib/confirm-copy'

/**
 * Copies a page's address, on a header: a round button of clear glass, 44px on a phone and an iPad, and a toast to say
 * the link went somewhere.
 */
interface CopyLinkButtonProps {
  url: string
  /** What it is called. */
  label: string
  /** What the toast says once the link is on the clipboard. */
  copiedLabel: string
}

export function CopyLinkButton(props: CopyLinkButtonProps) {
  const clipboard = useCopy()

  async function copy(): Promise<void> {
    if (await clipboard.copy(props.url)) {
      await confirmCopy(props.copiedLabel)
    }
  }

  return (
    <Button
      data-slot='copy-link-button'
      variant='glass'
      size='icon'
      aria-label={props.label}
      onClick={() => void copy()}
      className='relative size-11 after:absolute after:-inset-0.5 desktop:size-10'
    >
      <Icon icon={Link04Icon} size={20} strokeWidth={2} className='size-5' />
    </Button>
  )
}
