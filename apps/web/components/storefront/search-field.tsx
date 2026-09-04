'use client'

import * as React from 'react'
import { Search01Icon } from '@hugeicons/core-free-icons'
import { useDebounceCallback } from 'usehooks-ts'
import { Icon } from '@altshelf/ui/components/icon'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@altshelf/ui/components/input-group'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * The one control on a page of two hundred rows that decides which of them a reader sees.
 *
 * `type="search"` rather than `type="text"`: it gives the field its role, its clear affordance on the platforms
 * that draw one, and the right keyboard on a phone. The base stylesheet already holds every input at
 * `max(16px, 1rem)`, because anything smaller makes iOS Safari zoom the page on focus and never zoom back.
 *
 * The callback is debounced, so filtering runs when the typing stops rather than on every keystroke.
 * `useDebounceCallback` also cancels on unmount, which a hand-rolled timer usually forgets to.
 */
interface SearchFieldProps {
  /** What the field searches, for a reader. A label, not a placeholder. */
  label: string
  placeholder?: string
  /** Called with the query once the typing settles. */
  onSearch: (query: string) => void
  /** How long to wait. The default is the shortest pause that reads as deliberate. */
  delayMs?: number
  /** What the field starts with — the query the address carried, so a copied link and the field agree. */
  defaultValue?: string | undefined
  className?: string | undefined
}

const DEFAULT_DELAY_MS = 300

/** `false` on the server and during hydration, `true` once the client has taken over: the store never changes. */
const subscribe = () => () => {}
const onClient = () => true
const onServer = () => false

export function SearchField(props: SearchFieldProps) {
  const search = useDebounceCallback(props.onSearch, props.delayMs ?? DEFAULT_DELAY_MS)
  // Written on the group so a test can wait for the field to be listening before it types: a keystroke before
  // hydration lands in the document and reaches no handler, which is invisible on a fast machine and reliable
  // on a slow one.
  const hydrated = React.useSyncExternalStore(subscribe, onClient, onServer)

  return (
    <InputGroup
      data-slot='search-field'
      data-hydrated={hydrated ? 'true' : undefined}
      className={cn('w-full', props.className)}
    >
      <InputGroupAddon>
        <Icon icon={Search01Icon} size={18} />
      </InputGroupAddon>
      <InputGroupInput
        type='search'
        aria-label={props.label}
        placeholder={props.placeholder}
        defaultValue={props.defaultValue}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => search(event.target.value)}
      />
    </InputGroup>
  )
}
