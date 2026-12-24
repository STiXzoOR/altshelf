import type * as React from 'react'
import { buttonVariants } from '@altshelf/ui/components/button'
import { cn } from '@altshelf/ui/lib/utils'
import { BackLink, type BackTarget } from '@/components/storefront/back-link'

/**
 * The bar a phone's product page has once its header has scrolled away: the way back, the icon, the name and Get.
 *
 * `product-bar` ties its arrival to the scroll, so no script runs for it and it stays a server component. Until then it
 * is `visibility: hidden`, which keeps its second Get out of the tab order and away from a screen reader. It stands
 * beside the header and never inside it, because the header clips. The controls on it are plain fills: no glass inside
 * glass.
 *
 * It has no view-transition name, though it stays put as the bars do: a new page starts at its top, where this is hidden,
 * and the browser would paint a named one's frost all the same.
 *
 * Back changes its colours and nothing else by a transition: one on everything would hide it 150ms after the bar.
 */
interface ProductBarProps {
  title: string
  back: BackTarget
  /** The icon, at 32px. None for a mature one, whose blur needs a control larger than it. */
  icon?: React.ReactNode
  /** The same Get or Add the header has. */
  action?: React.ReactNode
}

export function ProductBar(props: ProductBarProps) {
  return (
    <div
      data-slot='product-bar'
      className='product-bar fixed inset-x-3 z-30 hidden items-center gap-2.5 rounded-full p-1.5 pe-3 text-foreground material-glass-thick phone:flex'
    >
      <BackLink
        {...props.back}
        className={cn(
          buttonVariants({ variant: 'ghost', size: 'icon-lg' }),
          'relative rounded-full bg-muted transition-colors after:absolute after:-inset-0.5'
        )}
      />
      {props.icon === undefined ? null : <span className='flex size-8 shrink-0'>{props.icon}</span>}
      <span data-slot='product-bar-title' className='min-w-0 flex-1 truncate text-title-3 font-semibold'>
        {props.title}
      </span>
      {props.action}
    </div>
  )
}
