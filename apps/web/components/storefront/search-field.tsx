'use client'

import * as React from 'react'
import { flushSync } from 'react-dom'
import { Search01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@altshelf/ui/components/icon'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@altshelf/ui/components/input-group'
import { cn } from '@altshelf/ui/lib/utils'
import type { SearchSuggestions, Suggestions } from '@/components/storefront/search-suggestions'
import { useRecentSearches } from '@/hooks/use-recent-searches'

/**
 * The search: a plain GET form that sends `q` to its results, so it works before a script has run and without one.
 *
 * `plain` is a fill of the label colour, for the sidebar, which is glass already. `glass` is the page's own, on a phone and
 * an iPad. The placeholder is stronger than the secondary label, which is short of AA on that fill in dark.
 *
 * With `suggestions` it suggests as the reader types. That is loaded when the field is first used and then takes the
 * field's place, with its words, its caret and its focus; until then, and where it cannot be loaded, this is the plain form.
 */
interface SearchFieldProps {
  /** What the field searches, for a reader. A label, not a placeholder. */
  label: string
  placeholder: string
  /** Where the form submits `q`, with the locale's prefix already on it. */
  action: string
  surface: 'plain' | 'glass'
  /** The plain field itself, for a caller that writes in it. */
  inputRef?: React.RefObject<HTMLInputElement | null> | undefined
  /** The query the field opens with, on the results. */
  defaultValue?: string | undefined
  /** Whether a search that is sent is one of the reader's recent ones: a search of everything, and not of one source. */
  remembers?: boolean | undefined
  suggestions?: Suggestions | undefined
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

interface Arrived {
  Suggestions: typeof SearchSuggestions
  /** What was in the field as it arrived. */
  typed: string
}

export function SearchField(props: SearchFieldProps) {
  // Written on the form so a test can wait for the field to be listening before it types.
  const hydrated = React.useSyncExternalStore(subscribe, onClient, onServer)
  const searches = useRecentSearches()
  const surface = SURFACE[props.surface]
  const ownRef = React.useRef<HTMLInputElement>(null)
  const plainRef = props.inputRef ?? ownRef
  const loading = React.useRef<Promise<void>>(null)
  const isComposing = React.useRef(false)
  const suggester = React.useRef<typeof SearchSuggestions>(null)
  const [arrived, setArrived] = React.useState<Arrived>()
  const [isPlain, setPlain] = React.useState(true)

  /**
   * Unless a word is being composed: an input method's half-written word belongs to the field it was begun in. At once,
   * because a letter typed between reading the field and replacing it would be in neither.
   */
  const putInPlace = () => {
    const Loaded = suggester.current
    if (Loaded !== null && !isComposing.current) {
      flushSync(() => {
        setArrived((before) => before ?? { Suggestions: Loaded, typed: plainRef.current?.value ?? '' })
      })
    }
  }

  const load = (): Promise<void> => {
    loading.current ??= import('@/components/storefront/search-suggestions').then(
      (loaded) => {
        suggester.current = loaded.SearchSuggestions
      },
      // No network, perhaps. The form still works, and the next use asks again.
      () => {
        loading.current = null
      }
    )
    return loading.current
  }

  /** Only once the field has the focus: a tap whose field went away under it would focus nothing. */
  const suggest = () => {
    // After the event that gave the focus, so the browser is done with the field.
    void load().then(() => setTimeout(putInPlace))
  }

  const input = {
    type: 'search',
    'aria-label': props.label,
    placeholder: props.placeholder,
    autoComplete: 'off',
    className: cn(
      // Chrome's own cross is blue in every scheme.
      'h-full placeholder:text-foreground/75 [&::-webkit-search-cancel-button]:hidden',
      surface.input
    )
  }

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
        {arrived === undefined || props.suggestions === undefined ? null : (
          <arrived.Suggestions
            suggestions={props.suggestions}
            defaultValue={arrived.typed}
            field={<InputGroupInput {...input} />}
            standsInFor={plainRef}
            onTaken={() => setPlain(false)}
          />
        )}
        {isPlain ? (
          <InputGroupInput
            {...input}
            ref={plainRef}
            name='q'
            defaultValue={props.defaultValue}
            onChange={props.onChange === undefined ? undefined : (event) => props.onChange?.(event.currentTarget.value)}
            {...(props.suggestions === undefined
              ? {}
              : {
                  // A finger comes down a moment before the focus, and an Android keyboard composes from the first letter.
                  onPointerDown: () => void load(),
                  onFocus: suggest,
                  onCompositionStart: () => {
                    isComposing.current = true
                  },
                  onCompositionEnd: () => {
                    isComposing.current = false
                    putInPlace()
                  }
                })}
          />
        ) : null}
      </InputGroup>
    </form>
  )
}
