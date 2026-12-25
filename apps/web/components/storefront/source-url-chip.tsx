'use client'

import { Copy01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { Button } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { useCopy } from '@/hooks/use-copy'
import { confirmCopy } from '@/lib/confirm-copy'

/**
 * A source's feed address, and the one gesture anybody wants to make with it.
 *
 * The address is shown in full, including whatever the publisher named the file. Constraint 11 forbids technical
 * detail on screen — a bundle identifier, a hash, an internal file name — and this is not that: it is the string
 * a person pastes into their client, so showing anything else would be showing them something they cannot use.
 *
 * A tick and a toast acknowledge it, because the clipboard gives no feedback of its own, and the toast is announced to a
 * reader who cannot see either.
 */
interface SourceUrlChipProps {
  /** Which feed this is — "PAL", "Classic". A short tag, not a sentence. */
  label: string
  url: string
  /** What the control does, for a reader. The address alone is not a purpose. */
  copyLabel: string
  /** What it says afterwards. */
  copiedLabel: string
  className?: string
}

export function SourceUrlChip(props: SourceUrlChipProps) {
  const clipboard = useCopy()

  async function copy(): Promise<void> {
    if (await clipboard.copy(props.url)) {
      await confirmCopy(props.copiedLabel)
    }
  }

  return (
    <Button
      data-slot='source-url-chip'
      variant='secondary'
      size='sm'
      onClick={() => void copy()}
      // As wide as the address and no wider: a chip beside another chip, not a bar across the column.
      className={cn('max-w-full justify-start', props.className)}
    >
      <span data-slot='source-url-chip-label' className='text-xs uppercase opacity-70'>
        {props.label}
      </span>
      <span data-slot='source-url-chip-url' className='min-w-0 flex-1 truncate font-normal'>
        {props.url}
      </span>
      <Icon icon={clipboard.copied ? Tick02Icon : Copy01Icon} size={16} strokeWidth={clipboard.copied ? 2.5 : 1.5} />
      {/* After the words on screen, so the name a reader hears is the chip they see followed by what it does. */}
      <span className='sr-only'>{props.copyLabel}</span>
    </Button>
  )
}
