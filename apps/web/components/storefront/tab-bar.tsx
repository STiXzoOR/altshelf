'use client'

import type { IconSvgElement } from '@hugeicons/react'
import { Button } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import { cn, cva } from '@altshelf/ui/lib/utils'
import { useTabBarHide } from '@/hooks/use-tab-bar-hide'
import { Link } from '@/i18n/navigation'

/**
 * The floating tab bar a phone and a tablet get instead of a sidebar.
 *
 * It slides away once the reader is past the fold and still going down, and comes back the moment they turn
 * round — the contract iOS uses, where chrome yields to content but is never more than a flick away. Under
 * `prefers-reduced-motion` it never hides at all, which `use-tab-bar-hide` decides.
 *
 * Settings is a button rather than a link. It opens a sheet in place, and a link would promise a page that does
 * not exist; `aria-haspopup="dialog"` is what tells a reader which of the two this is.
 */
export interface TabBarItem {
  href: string
  label: string
  icon: IconSvgElement
  current?: boolean
}

export interface TabBarSettings {
  label: string
  icon: IconSvgElement
  onOpen: () => void
}

interface TabBarProps {
  items: readonly TabBarItem[]
  settings: TabBarSettings
  /** What this navigation is called, for a reader choosing between landmarks. */
  label: string
  className?: string
}

const tabBarVariants = cva(
  'fixed inset-x-3 bottom-3 z-40 rounded-full border border-border/60 bg-background/80 shadow-lg transition-transform duration-300 supports-backdrop-filter:backdrop-blur-xl [@media(prefers-reduced-transparency:reduce)]:bg-background lg:hidden',
  { variants: { hidden: { true: 'translate-y-32', false: 'translate-y-0' } } }
)

const itemVariants = cva(
  'flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-full active:opacity-60',
  {
    variants: { current: { true: 'text-primary', false: 'text-muted-foreground' } },
    defaultVariants: { current: false }
  }
)

export function TabBar(props: TabBarProps) {
  const isHidden = useTabBarHide()

  return (
    <nav
      data-slot='tab-bar'
      data-hidden={isHidden ? 'true' : undefined}
      aria-label={props.label}
      // `env()` is a platform value rather than a step on any scale, so it is set here rather than invented as a
      // token: a phone with a home indicator needs the bar above it and no other size exists.
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      className={cn(tabBarVariants({ hidden: isHidden }), props.className)}
    >
      <ul className='flex h-14 items-stretch px-2'>
        {props.items.map((item) => (
          <li key={item.href} className='flex-1'>
            <Button
              data-slot='tab-bar-item'
              variant='ghost'
              render={<Link href={item.href} aria-current={item.current === true ? 'page' : undefined} />}
              className={itemVariants({ current: item.current === true })}
            >
              <Icon icon={item.icon} size={24} strokeWidth={item.current === true ? 2 : 1.5} />
              <span className='text-xs leading-none font-medium'>{item.label}</span>
            </Button>
          </li>
        ))}
        <li className='flex-1'>
          <Button
            data-slot='tab-bar-settings'
            variant='ghost'
            aria-haspopup='dialog'
            onClick={props.settings.onOpen}
            className={itemVariants({ current: false })}
          >
            <Icon icon={props.settings.icon} size={24} strokeWidth={1.5} />
            <span className='text-xs leading-none font-medium'>{props.settings.label}</span>
          </Button>
        </li>
      </ul>
    </nav>
  )
}
