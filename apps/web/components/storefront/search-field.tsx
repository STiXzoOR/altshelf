'use client'

import * as React from 'react'
import { Search01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@altshelf/ui/components/icon'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@altshelf/ui/components/input-group'
import { cn } from '@altshelf/ui/lib/utils'
import { useRecentSearches } from '@/hooks/use-recent-searches'

/**
 * The search: a plain GET form that sends `q` to its results, so it works before a script has run and without one.
 *
 * `plain` is a fill of the label colour, for the sidebar, which is glass already. `glass` is the page's own, on a phone and
 * an iPad. The placeholder is stronger than the secondary label, which is short of AA on that fill in dark.
 */
interface SearchFieldProps {
  /** What the field searches, for a reader. A label, not a placeholder. */
  label: string
  placeholder: string
  /** Where the form submits `q`, with the locale's prefix already on it. */
  action: string
  surface: 'plain' | 'glass'
  /** The query the field opens with, on the results. */
  defaultValue?: string | undefined
  /** Whether a search that is sent is one of the reader's recent ones: a search of everything, and not of one source. */
  remembers?: boolean | undefined
  onChange?: ((value: string) => void) | undefined
  onSubmit?: ((event: React.FormEvent<HTMLFormElement>) => void) | undefined
  'data-slot'?: string | undefined
  className?: string | undefined
}

/** `false` on the server and during hydration, `true` once the client has taken over: the store never changes. */
const subscribe = () => () => {}
const onClient = () => true
const onServer = () => false

const SURFACE = {
  plain: { group: 'h-9 bg-foreground/6 any-pointer-coarse:h-11', input: 'text-sm any-pointer-coarse:text-base' },
  glass: { group: 'h-12 material-glass', input: 'ps-2.5 text-base md:text-base' }
} as const

export function SearchField(props: SearchFieldProps) {
  // Written on the form so a test can wait for the field to be listening before it types.
  const hydrated = React.useSyncExternalStore(subscribe, onClient, onServer)
  const searches = useRecentSearches()
  const surface = SURFACE[props.surface]

  return (
    <form
      role='search'
      aria-label={props.label}
      action={props.action}
      method='get'
      data-slot={props['data-slot'] ?? 'search-field'}
      data-hydrated={hydrated ? 'true' : undefined}
      className={props.className}
      onSubmit={(event) => {
        if (props.remembers === true) {
          searches.remember(String(new FormData(event.currentTarget).get('q') ?? ''))
        }
        props.onSubmit?.(event)
      }}
    >
      <InputGroup className={cn('rounded-full border-0', surface.group)}>
        <InputGroupAddon className={props.surface === 'plain' ? 'ps-3' : "ps-4 [&>svg:not([class*='size-'])]:size-4.5"}>
          <Icon
            icon={Search01Icon}
            size={props.surface === 'plain' ? 16 : 18}
            strokeWidth={2.2}
            className='text-foreground/75'
          />
        </InputGroupAddon>
        <InputGroupInput
          type='search'
          name='q'
          aria-label={props.label}
          placeholder={props.placeholder}
          autoComplete='off'
          defaultValue={props.defaultValue}
          onChange={props.onChange === undefined ? undefined : (event) => props.onChange?.(event.currentTarget.value)}
          className={cn('h-full placeholder:text-foreground/75', surface.input)}
        />
      </InputGroup>
    </form>
  )
}
