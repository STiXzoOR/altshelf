'use client'

import * as React from 'react'
import { Search01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import type { TabBarProps } from '@/components/storefront/tab-bar'
import { TabSelection } from '@/components/storefront/tab-selection'
import { Link } from '@/i18n/navigation'

/**
 * The bar's destinations, which answer the touch.
 *
 * The router says nothing until the next page is there, and on a slow network that is seconds in which a tap looks lost.
 * So the word and the glyph are lit as the finger lands, and go back if the touch turns out to be none. The fill moves
 * with the click: it is a view transition, and while the browser takes the pictures for one, a finger that lifts lifts
 * from the root and not from the link, so its click is lost. `aria-current` waits for the page: it says where the reader is.
 */

// The tabs are as wide as each other, but none is narrower than its word: "Aujourd’hui" on the narrowest phone.
const CAPSULE = { bottom: 'h-15.5 min-w-0 flex-1', top: 'h-12 gap-0.5' }

const TAB = {
  // The footnote's size until it stops fitting.
  bottom: 'h-13.5 flex-col justify-center gap-0.5 text-[length:min(0.625rem*var(--rem-scale),12px)] leading-[1.2]',
  // 40px drawn, 44 to the finger.
  top: "h-10 px-4.5 text-body after:absolute after:inset-x-0 after:-inset-y-0.5 after:content-['']"
}

const FOCUS = 'outline-none focus-visible:ring-2 focus-visible:ring-ring'

/** How long after the finger lifts a click can still come. */
const CLICK_COMES_MS = 500

type Press = Pick<React.MouseEvent, 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'>

const staysInThisTab = (press: Press): boolean =>
  press.button === 0 && !press.metaKey && !press.ctrlKey && !press.shiftKey && !press.altKey

/** What a destination listens to, so that the bar shows it from the touch on. */
type PressHandlers = Pick<React.ComponentProps<'a'>, 'onPointerDown' | 'onPointerUp' | 'onPointerCancel' | 'onClick'>

interface SelectedTab {
  /** The destination that is lit: the one under the finger, or the one last pressed, and else the page's own. */
  lit: string | undefined
  /** Where the fill is, which waits for the click. */
  filled: string | undefined
  handlersFor: (href: string) => PressHandlers
}

function useSelectedTab(current: string | undefined): SelectedTab {
  const [touched, setTouched] = React.useState<string>()
  const [clicked, setClicked] = React.useState<string>()
  const [seen, setSeen] = React.useState(current)
  const lifting = React.useRef<ReturnType<typeof setTimeout>>(undefined)

  // The page has come, or another one has: what was pressed on the one before says nothing about it.
  if (seen !== current) {
    setSeen(current)
    setTouched(undefined)
    setClicked(undefined)
  }

  React.useEffect(() => {
    const forget = () => {
      setTouched(undefined)
      setClicked(undefined)
    }
    // A page the browser kept whole, with the press that left it.
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        forget()
      }
    }
    window.addEventListener('popstate', forget)
    window.addEventListener('pageshow', onShow)

    return () => {
      clearTimeout(lifting.current)
      window.removeEventListener('popstate', forget)
      window.removeEventListener('pageshow', onShow)
    }
  }, [])

  return {
    lit: touched ?? clicked ?? current,
    filled: clicked ?? current,
    handlersFor: (href) => ({
      onPointerDown: (event) => {
        clearTimeout(lifting.current)
        if (staysInThisTab(event)) {
          setTouched(href)
        }
      },
      onPointerUp: () => {
        clearTimeout(lifting.current)
        lifting.current = setTimeout(() => setTouched(undefined), CLICK_COMES_MS)
      },
      onPointerCancel: () => setTouched(undefined),
      onClick: (event) => {
        clearTimeout(lifting.current)
        setTouched(undefined)
        if (staysInThisTab(event)) {
          setClicked(href)
        }
      }
    })
  }
}

export function TabBarTabs(props: Pick<TabBarProps, 'placement' | 'tabs' | 'search'>) {
  const isBottom = props.placement === 'bottom'
  const selected = useSelectedTab([...props.tabs, props.search].find((link) => link.current)?.href)
  // A deferred value is a transition of its own, which is what moves it. The word and the glyph never wait for it.
  const filled = React.useDeferredValue(selected.filled)

  return (
    <>
      <ul
        data-slot='tab-bar-tabs'
        className={cn('flex items-center rounded-full px-1 material-bar', CAPSULE[props.placement])}
      >
        {props.tabs.map((tab) => {
          const isSelected = tab.href === selected.lit

          return (
            <li key={tab.href} className={cn(isBottom && 'min-w-fit flex-1')}>
              <Link
                href={tab.href}
                aria-current={tab.current ? 'page' : undefined}
                data-slot='tab-bar-tab'
                className={cn(
                  'relative isolate flex items-center rounded-full whitespace-nowrap text-foreground',
                  TAB[props.placement],
                  isSelected ? 'font-semibold' : 'font-medium',
                  FOCUS
                )}
                {...selected.handlersFor(tab.href)}
              >
                {tab.href === filled ? <TabSelection placement={props.placement} tab={tab.href} /> : null}
                {isBottom ? (
                  <Icon
                    icon={tab.icon}
                    size={24}
                    strokeWidth={isSelected ? 2 : 1.7}
                    {...(isSelected ? { className: 'text-primary' } : {})}
                  />
                ) : null}
                <span data-slot='tab-bar-label'>{tab.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>

      <Link
        href={props.search.href}
        aria-label={props.search.label}
        aria-current={props.search.current ? 'page' : undefined}
        data-slot='tab-bar-search'
        className={cn(
          // Its ring is inside, on its own glass: any page may scroll behind it.
          'flex shrink-0 items-center justify-center rounded-full material-bar focus-visible:ring-inset',
          isBottom ? 'size-15.5' : 'size-12',
          props.search.href === selected.lit ? 'text-primary' : 'text-foreground',
          FOCUS
        )}
        {...selected.handlersFor(props.search.href)}
      >
        <Icon icon={Search01Icon} size={isBottom ? 24 : 20} strokeWidth={2} />
      </Link>
    </>
  )
}
