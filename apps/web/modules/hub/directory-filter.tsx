'use client'

import { useLocale, useTranslations } from 'next-intl'
import { Search01Icon } from '@hugeicons/core-free-icons'
import { debounce, useQueryStates } from 'nuqs'
import { Icon } from '@altshelf/ui/components/icon'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@altshelf/ui/components/input-group'
import { Segmented } from '@/components/storefront/segmented'
import { localePath } from '@/i18n/paths'
import { directoryParsers, type TrustFilter } from '@/modules/hub/directory-params'
import type { SegmentedOption } from '@/modules/shell/options'

/**
 * What narrows the directory: the words of a name, and who runs a source. Both are the address (§7.4).
 *
 * `shallow: false`, because the directory is read on the server and each is a request, not a sort in the browser. Either
 * one goes back to the first page. A chosen trust level is a place in the history; what is typed replaces the one before
 * it, and is asked for once the typing rests. Before the page is ready the field is a plain form for the same address.
 */
interface DirectoryFilterProps {
  /** How many sources there are to search. */
  count: number
}

const TYPING_RESTS_MS = 250

export function DirectoryFilter(props: DirectoryFilterProps) {
  const [state, setState] = useQueryStates(directoryParsers, { history: 'push', shallow: false })
  const t = useTranslations('hub')
  const words = useTranslations('source')
  const label = t('sourcesSearch')

  const options: readonly SegmentedOption<TrustFilter>[] = [
    { value: 'all', label: t('trustAll') },
    { value: 'official', label: words('trustOfficial') },
    { value: 'developer', label: words('trustDeveloper') },
    { value: 'community', label: words('trustCommunity') },
    { value: 'unverified', label: words('trustUnverified') }
  ]

  return (
    <div data-slot='directory-toolbar' className='grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]'>
      <form
        role='search'
        aria-label={label}
        action={localePath(useLocale(), '/sources')}
        method='get'
        onSubmit={(event) => {
          event.preventDefault()
          // What was typed is in the address already, or on its way there: this only brings it forward.
          void setState({ q: state.q === '' ? null : state.q, page: null }, { history: 'replace' })
          // A phone's keyboard goes with the focus, and shows what was found.
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur()
          }
        }}
      >
        {state.trust === 'all' ? null : <input type='hidden' name='trust' value={state.trust} />}
        <InputGroup className='h-12 rounded-full border-0 material-glass'>
          <InputGroupAddon className='ps-4'>
            <Icon icon={Search01Icon} size={18} strokeWidth={2.2} className='size-4.5 text-foreground/75' />
          </InputGroupAddon>
          <InputGroupInput
            type='search'
            name='q'
            aria-label={label}
            placeholder={t('sourcesSearchPlaceholder', { count: props.count })}
            autoComplete='off'
            value={state.q}
            onChange={(event) =>
              void setState(
                { q: event.currentTarget.value === '' ? null : event.currentTarget.value, page: null },
                { history: 'replace', limitUrlUpdates: debounce(TYPING_RESTS_MS) }
              )
            }
            className='h-full text-base placeholder:text-foreground/75'
          />
        </InputGroup>
      </form>
      <Segmented
        label={t('trustFilter')}
        value={state.trust}
        onValueChange={(trust) => void setState({ trust, page: null })}
        options={options}
        className='h-12 desktop:h-12'
      />
    </div>
  )
}
