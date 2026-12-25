'use client'

import { WifiOff01Icon } from '@hugeicons/core-free-icons'
import { Alert, AlertTitle } from '@altshelf/ui/components/alert'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { useOnline } from '@/hooks/use-online'

/**
 * Says, over a page the reader kept from before, that there is no network.
 *
 * The region is always in the page and empty while there is a network, because a screen reader announces what arrives in
 * a region and not a region that arrives. It is a status and not an alert: nothing here has to interrupt.
 *
 * It has its own room under the title and then stays in sight as the page scrolls: under an iPhone's clock, or
 * under the bar an app's page has there, under an iPad's tab bar and near a desktop's edge. It lies over the page and under every bar, and leaves the pointer to
 * the page wherever it draws nothing.
 */
interface OfflineBannerProps {
  message: string
}

/** The capsule brings 8px of air of its own. */
const PLACE =
  'phone:top-[env(safe-area-inset-top)] phone:in-[main:has([data-slot=product-bar])]:top-[calc(var(--product-bar-top)+var(--product-bar-height)+var(--spacing))] tablet:top-[calc(max(var(--spacing)*5,env(safe-area-inset-top))+var(--spacing)*12)] desktop:top-1'

export function OfflineBanner(props: OfflineBannerProps) {
  const isOnline = useOnline()

  return (
    <div
      data-slot='offline-banner'
      role='status'
      className={cn('pointer-events-none sticky z-20 flex justify-center px-(--gutter)', PLACE)}
    >
      {isOnline ? null : (
        <Alert
          role={undefined}
          data-slot='offline-banner-capsule'
          className='pointer-events-auto mt-2 mb-3 flex w-auto items-center gap-2.5 rounded-full px-4 py-2.5 text-foreground material-glass-thick *:[svg]:translate-y-0'
        >
          <Icon icon={WifiOff01Icon} size={18} strokeWidth={2} />
          <AlertTitle className='text-callout font-semibold'>{props.message}</AlertTitle>
        </Alert>
      )}
    </div>
  )
}
