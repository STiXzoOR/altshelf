'use client'

import * as React from 'react'
import { flushSync } from 'react-dom'
import { loadStoreMenu } from '@/components/storefront/load-store-menu'
import type { StoreMenuPanel } from '@/components/storefront/store-menu-panel'
import { storeMenuTrigger, StoreMenuWords } from '@/components/storefront/store-menu-words'
import { type StoreFilter, useStore } from '@/hooks/use-store'
import { sayFailed } from '@/lib/say-failed'
import { whenIdle } from '@/lib/when-idle'
import type { SegmentedOption } from '@/modules/shell/options'

/**
 * The store filter as the sidebar's lockup menu — `apps.apple.com`'s platform switcher (spec §20.5).
 *
 * The App Store's sidebar header reads "App Store for iPhone ⌄" and drops a menu of platforms. AltShelf has one
 * platform and five stores, so the lockup reads "AltShelf for AltStore PAL ⌄" and the menu chooses the reader's
 * store. Choosing writes the cookie and asks for the page again (ADR 0048); nothing is hidden here.
 *
 * It lies on glass, over a page of any brightness, so its words are the label colour and the store is said in weight: the
 * key colour is short of AA there. The trigger's visible words are the connective and the current store; its accessible
 * name carries the menu's label first, so a reader hears what the control is before what it says.
 *
 * The menu comes once the page is idle and the button is on the screen, or with the press. The sidebar is in every page,
 * and a phone, which never shows it, would load the menu for nothing.
 */
export interface StoreMenuOption extends SegmentedOption<StoreFilter> {
  /** The store's words after the connective, where they are not its name: "every store". */
  inPhrase?: string
}

export interface StoreMenuProps {
  /** What the menu chooses, for a reader: "Store". */
  label: string
  /** The word between the site's name and the store's: "for". A prop, never a literal — §18. */
  connective?: string | undefined
  options: readonly StoreMenuOption[]
  /** Said where a press cannot have the menu, as without a network. */
  failed: string
  className?: string | undefined
}

export function StoreMenu(props: StoreMenuProps) {
  const [store, setStore] = useStore()
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  /** While a mouse or a finger is down: a button that is made again before the click would lose it. */
  const isPressed = React.useRef(false)
  const isAsking = React.useRef(false)
  const [menu, setMenu] = React.useState<{ Panel: typeof StoreMenuPanel }>()
  const isHere = menu !== undefined

  /** The button is made again with the menu, so a reader who is at it is put back. */
  const putInPlace = React.useCallback((Panel: typeof StoreMenuPanel) => {
    const isAtIt = triggerRef.current !== null && triggerRef.current === document.activeElement
    flushSync(() => setMenu({ Panel }))
    if (isAtIt) {
      triggerRef.current?.focus({ preventScroll: true })
    }
  }, [])

  React.useEffect(() => {
    if (isHere) {
      return undefined
    }
    let isWanted = true
    const stop = whenIdle(() => {
      if (triggerRef.current?.checkVisibility() === true) {
        // Without a network it fails. The press asks again and says so.
        void loadStoreMenu().then(
          (Panel) => (isWanted && !isPressed.current ? putInPlace(Panel) : undefined),
          () => undefined
        )
      }
    })

    return () => {
      isWanted = false
      stop()
    }
  }, [isHere, putInPlace])

  async function open(): Promise<void> {
    // The second press of two is for the menu that is on its way.
    if (isAsking.current) {
      return
    }
    isAsking.current = true
    const Panel = await loadStoreMenu().catch(() => null)
    isAsking.current = false

    // The reader may have left for another page while it loaded.
    if (triggerRef.current === null) {
      return
    }
    if (Panel === null) {
      await sayFailed(props.failed)
      return
    }
    putInPlace(Panel)
    triggerRef.current.click()
  }

  const release = () => {
    isPressed.current = false
  }

  if (menu !== undefined) {
    return (
      <menu.Panel
        label={props.label}
        connective={props.connective}
        options={props.options}
        className={props.className}
        store={store}
        onChoose={setStore}
        triggerRef={triggerRef}
      />
    )
  }

  return (
    <button
      ref={triggerRef}
      type='button'
      data-slot='store-menu-trigger'
      aria-haspopup='menu'
      aria-expanded='false'
      className={storeMenuTrigger(props.className)}
      onPointerDown={() => {
        isPressed.current = true
      }}
      onPointerLeave={release}
      onPointerCancel={release}
      onClick={() => {
        release()
        void open()
      }}
    >
      <StoreMenuWords
        label={props.label}
        connective={props.connective}
        current={props.options.find((option) => option.value === store) ?? props.options[0]}
      />
    </button>
  )
}
