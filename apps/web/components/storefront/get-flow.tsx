'use client'

import * as React from 'react'
import { flushSync } from 'react-dom'
import type { StoreId } from '@altshelf/constants/catalog'
import { storesFor } from '@altshelf/constants/stores'
import type { Kind } from '@altshelf/core/kinds'
import { Button } from '@altshelf/ui/components/button'
import {
  createPopoverController,
  ResponsivePopover,
  ResponsivePopoverTrigger
} from '@altshelf/ui/components/responsive-popover'
import { Spinner } from '@altshelf/ui/components/spinner'
import { SERVED_DEVICE, useDeviceClass } from '@altshelf/ui/hooks/use-device-class'
import type { DeviceClass } from '@altshelf/ui/lib/device-class'
import { cn } from '@altshelf/ui/lib/utils'
import { useOnline } from '@/hooks/use-online'
import { type StoreFilter, useStore } from '@/hooks/use-store'
import { openLink } from '@/lib/open-link'
import { usePageIsHere } from '@/lib/page-here'
import { sayFailed } from '@/lib/say-failed'
import type { OpeningWords } from '@/lib/say-opening'
import { whenHidden } from '@/lib/when-hidden'
import { whenIdle } from '@/lib/when-idle'
import type { GetTarget, ResolvedTarget } from '@/modules/storefront/get-links'

/**
 * Get, from anywhere on a page (redesign §7.1).
 *
 * The page has one panel, whichever of its hundred rows is pressed: a sheet on a phone, a popover beside the button on an
 * iPad and on a desktop. The buttons are all that a page has in its first load. The panel, and what works out a store's
 * link, come once the page is idle or with the first touch, so a page that nobody gets anything from does not pay for them.
 *
 * A Get opens the panel when there is something to ask: which store, or on a desktop, where no store runs, which phone.
 * With a store chosen it goes straight there, and is then a plain button and no trigger.
 */
export interface GetRequest {
  target: GetTarget
  /** What the page knows already, so that nothing is asked for. */
  resolved?: ResolvedTarget | undefined
}

export interface GetPanelProps {
  /** The one it was opened on. */
  device: DeviceClass
  /** Hands a link to a store, and closes the panel. */
  onOpen: (store: StoreId, href: string) => void
}

/** What comes after the first load. */
export interface GetEngine {
  /** The popover's content, written from the `GetRequest` it was opened with. */
  Panel: React.ComponentType<GetPanelProps>
  /** Asks for what is not known yet, so that it is there when it is needed. */
  prepare: (request: GetRequest) => void
  /** A store's link, or null where it has none or nobody could be asked. At once where the answer is here. */
  linkOf: (store: StoreId, request: GetRequest) => string | null | Promise<string | null>
  sayOpening: (words: OpeningWords) => Promise<void>
}

export interface GetWords {
  /** A button's name: "Get Delta", "Add STiX Apps". */
  title: (target: GetTarget) => string
  /** A button's name without a network: its own name, and why it does nothing. */
  offline: (name: string) => string
  /** That the panel could not be loaded. */
  failed: string
  /** What is said while a store opens. */
  opening: (store: StoreId) => OpeningWords
}

interface GetFlow {
  controller: ReturnType<typeof createPopoverController<GetRequest>>
  store: StoreFilter
  device: DeviceClass
  isOnline: boolean
  words: GetWords
  /** The engine, or null where it cannot come. */
  load: () => Promise<GetEngine | null>
  engine: GetEngine | undefined
  open: (engine: GetEngine, store: StoreId, href: string) => void
  /** Begins a press that has to wait, and takes back the one before it. */
  startPress: () => AbortController
}

const GetFlowContext = React.createContext<GetFlow | null>(null)

function useGetFlow(): GetFlow {
  const flow = React.useContext(GetFlowContext)
  if (flow === null) {
    throw new Error('a Get is outside the page’s GetFlowProvider')
  }
  return flow
}

interface GetFlowProviderProps {
  words: GetWords
  /** Brings what no page has in its first load. */
  engine: () => Promise<GetEngine>
  /** Brings it once the page is idle, so that the first press opens a panel that is there. */
  loadsWhenIdle?: boolean
  children: React.ReactNode
}

export function GetFlowProvider(props: GetFlowProviderProps) {
  const [controller] = React.useState(() => createPopoverController<GetRequest>())
  const [chosenStore] = useStore()
  // Every page reads this, and is drawn anew when it changes before React has the page.
  const isPageHere = usePageIsHere()
  const measured = useDeviceClass()
  const screen = isPageHere ? measured : SERVED_DEVICE
  const isConnected = useOnline()
  const isOnline = isConnected || !isPageHere
  const [engine, setEngine] = React.useState<GetEngine>()
  // While the panel is open the page's buttons stay as they are, whatever becomes of the store and the window: the one
  // that opened it would turn from a trigger into a plain button, and close it on the reader.
  const [atOpen, setAtOpen] = React.useState<Pick<GetFlow, 'store' | 'device'>>()
  const store = atOpen?.store ?? chosenStore
  const device = atOpen?.device ?? screen
  /** Only the latest press counts. A reader who presses another has changed their mind. */
  const latest = React.useRef<AbortController>(null)
  const words = props.words
  const bring = props.engine
  const loadsWhenIdle = props.loadsWhenIdle === true

  React.useEffect(
    // Offline, or in a tab older than the deployment, it fails. The press asks again and says so.
    () => (loadsWhenIdle && isPageHere ? whenIdle(() => void bring().then(setEngine, () => undefined)) : undefined),
    [bring, loadsWhenIdle, isPageHere]
  )

  // Nor does one that was made for the store before this.
  React.useEffect(() => () => latest.current?.abort(), [chosenStore])

  // Nor does one whose answer can no longer come.
  React.useEffect(() => {
    if (!isOnline) {
      latest.current?.abort()
    }
  }, [isOnline])

  function startPress(): AbortController {
    latest.current?.abort()
    const press = new AbortController()
    latest.current = press
    return press
  }

  async function load(): Promise<GetEngine | null> {
    try {
      const loaded = await bring()
      setEngine(loaded)
      return loaded
    } catch {
      return null
    }
  }

  function open(loaded: GetEngine, chosen: StoreId, href: string): void {
    controller.close()
    // Not waited for: the store has to open within the press.
    void loaded.sayOpening(words.opening(chosen))
    openLink(href)
  }

  /** The panel shows itself when it comes, and a press on a button that shows nothing has to be answered. */
  async function bringPanel(): Promise<void> {
    if ((await load()) === null) {
      controller.close()
      await sayFailed(words.failed)
    }
  }

  return (
    <GetFlowContext.Provider value={{ controller, store, device, isOnline, words, load, engine, open, startPress }}>
      {/* The page is inside it: a trigger that is not is a plain button until the popover finds it, and is then made
          again, which would lose the focus of a reader who was there first. */}
      <ResponsivePopover
        controller={controller}
        isAsServed={!isPageHere}
        onOpenChange={(isOpen) => {
          setAtOpen(isOpen ? { store, device } : undefined)
          if (isOpen) {
            latest.current?.abort()
          }
          if (isOpen && engine === undefined) {
            void bringPanel()
          }
        }}
      >
        {props.children}
        {engine === undefined ? null : (
          <engine.Panel device={device} onOpen={(chosen, href) => open(engine, chosen, href)} />
        )}
      </ResponsivePopover>
    </GetFlowContext.Provider>
  )
}

/** Whether a store installs any of these kinds, which for every store means that some store does. */
function isInstalledBy(kinds: readonly Kind[], store: StoreFilter): boolean {
  const stores = storesFor(kinds)
  return store === 'all' ? stores.length > 0 : stores.includes(store)
}

/** How long a Get turns where nothing opens. The toast stays. */
const OPENING_MS = 4000

const TONES = {
  /** A row's, and a page's own on a plain ground. */
  list: { variant: 'pill' },
  /** On a publisher's artwork. */
  clear: { variant: 'glass' },
  /** The page's one action, on its header: larger than a row's. */
  header: { variant: 'glass', className: 'h-9 min-w-22 text-title-3 desktop:h-7' }
} as const

/** The word alone fades: an opacity on the pill would put out the frost of one that is glass. */
const WORD = 'in-aria-disabled:opacity-50'

interface GetButtonProps extends GetRequest {
  /** The word on it: "Get", or "Add" for a source. */
  label: string
  tone?: keyof typeof TONES
  /** Its whole name where the label says more than its target's title does. */
  name?: string
  className?: string
}

export function GetButton(props: GetButtonProps) {
  const flow = useGetFlow()
  const button = React.useRef<HTMLButtonElement>(null)
  /** The store a press could not go to, so that the panel has to say why. */
  const [refusedBy, setRefusedBy] = React.useState<StoreFilter>()
  /** From the press until its link is known, and then while the store opens. */
  const [progress, setProgress] = React.useState<'waiting' | 'opening'>()
  const press = React.useRef<AbortController>(null)
  const isBusy = progress !== undefined
  const tone = TONES[props.tone ?? 'list']
  const store = flow.store
  const request: GetRequest = { target: props.target, resolved: props.resolved }

  // A Get that has left the page opens nothing on the next one.
  React.useEffect(() => () => press.current?.abort(), [])

  // Nor does one whose reader has gone to another app. The store that opened is one, and is what ends the turning.
  React.useEffect(() => (isBusy ? whenHidden(() => press.current?.abort()) : undefined), [isBusy])

  React.useEffect(() => {
    if (progress !== 'opening') {
      return undefined
    }
    const timer = window.setTimeout(() => setProgress(undefined), OPENING_MS)

    return () => window.clearTimeout(timer)
  }, [progress])

  const chosen = store === 'all' || flow.device === 'desktop' || refusedBy === store ? undefined : store

  /** From the first touch, so that the answer is there when the finger lifts. */
  async function prepare(): Promise<void> {
    const engine = flow.engine ?? (await flow.load())
    engine?.prepare(request)
  }

  async function goTo(to: StoreId): Promise<void> {
    if (isBusy) {
      return
    }
    const mine = flow.startPress()
    mine.signal.addEventListener('abort', () => setProgress(undefined))
    press.current = mine
    setProgress('waiting')

    // Nothing is waited for that is here: a browser follows a link into an app most readily while it is still being
    // pressed.
    const engine = flow.engine ?? (await flow.load())
    if (mine.signal.aborted) {
      return
    }
    if (engine === null) {
      setProgress(undefined)
      await sayFailed(flow.words.failed)
      return
    }
    const found = engine.linkOf(to, request)
    const href = found instanceof Promise ? await found : found
    if (mine.signal.aborted) {
      return
    }

    if (href !== null) {
      setProgress('opening')
      flow.open(engine, to, href)
      return
    }
    // Now it does open something, so it becomes the panel's trigger, and is pressed as one.
    flushSync(() => {
      setProgress(undefined)
      setRefusedBy(to)
    })
    button.current?.focus()
    button.current?.click()
  }

  const name = props.name ?? flow.words.title(props.target)
  // Without a network it stays where the Tab key stops, so that a listener hears why it does nothing.
  const shared = {
    'data-slot': 'get-button',
    'aria-label': flow.isOnline ? name : flow.words.offline(name),
    disabled: !flow.isOnline,
    focusableWhenDisabled: true,
    onPointerDown: flow.isOnline ? () => void prepare() : undefined,
    className: cn('className' in tone ? tone.className : undefined, props.className)
  }

  // A row says nothing about a store that cannot install it: its app's page does.
  if (props.target.kind === 'app' && !isInstalledBy(props.target.kinds, store)) {
    return null
  }

  if (chosen === undefined) {
    return (
      <ResponsivePopoverTrigger
        payload={request}
        render={<Button ref={button} variant={tone.variant} size='pill' />}
        {...shared}
      >
        <span className={WORD}>{props.label}</span>
      </ResponsivePopoverTrigger>
    )
  }

  return (
    <Button
      ref={button}
      variant={tone.variant}
      size='pill'
      {...shared}
      aria-busy={isBusy}
      onClick={() => void goTo(chosen)}
    >
      {/* The word keeps its room, so the pill does not change its size. */}
      <span className={cn(WORD, isBusy && 'invisible')}>{props.label}</span>
      {/* The button says that it is busy, so this says nothing. */}
      {isBusy ? <Spinner aria-hidden='true' aria-label={undefined} role={undefined} className='absolute' /> : null}
    </Button>
  )
}
