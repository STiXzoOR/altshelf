'use client'

import * as React from 'react'
import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@altshelf/ui/components/button'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * The Close in a corner: a circle of 32px that a finger finds at 44. Its word is the caller's to give.
 *
 * It stands in a file of its own so that a toast, which loads by itself, does not bring the dialog with it.
 */
export function CloseMark({ className, ...props }: React.ComponentProps<typeof Button>) {
  return (
    <Button
      variant='ghost'
      size='icon-sm'
      className={cn(
        "absolute top-4 end-4 rounded-full bg-muted text-muted-foreground after:absolute after:-inset-1.5 after:content-['']",
        className
      )}
      {...props}
    >
      <HugeiconsIcon icon={Cancel01Icon} size={15} strokeWidth={2.6} />
    </Button>
  )
}
