'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { buttonVariants } from '@altshelf/ui/components/button'
import { IntentLink } from '@/components/storefront/intent-link'
import { useRouter } from '@/i18n/navigation'
import { withoutLocale } from '@/i18n/paths'
import { forgetShared, readShared } from '@/lib/shared'
import { siteUrl } from '@/lib/site'
import { sharedAddress, sharedSource } from '@/modules/share/address'
import { offerAddress } from '@/modules/submit/prefill'

type Outcome = { kind: 'found'; path: string } | { kind: 'unlisted' } | { kind: 'nothing' } | { kind: 'failed' }

interface SourceIds {
  sources: Record<string, string>
}

const HERE = '/share'

/** A page of ours, as a path without its language. One slash in front, because two are another site's address. */
const ownPath = (address: URL): string => `/${withoutLocale(address.pathname).replace(/^\/+/, '')}${address.search}`

async function lookUp(): Promise<Outcome> {
  const shared = await readShared()
  const address = shared === undefined ? undefined : sharedAddress(shared)
  if (address === undefined) {
    return { kind: 'nothing' }
  }
  if (address.origin === new URL(siteUrl('/')).origin) {
    return ownPath(address) === HERE ? { kind: 'nothing' } : { kind: 'found', path: ownPath(address) }
  }

  // Every source, and not a question about this one: what was shared is nobody's business but the reader's.
  const answer = await fetch('/api/source-ids')
  if (!answer.ok) {
    return { kind: 'failed' }
  }
  const ids = (await answer.json()) as SourceIds
  const path = sharedSource(address, ids.sources)
  if (path !== undefined) {
    return { kind: 'found', path }
  }
  offerAddress(address.href)

  return { kind: 'unlisted' }
}

/** Forgets the link once it has led somewhere, or nowhere. One that could not be checked is there for a reload. */
async function open(): Promise<Outcome> {
  const outcome = await lookUp()
  if (outcome.kind !== 'failed') {
    await forgetShared()
  }

  return outcome
}

/** Reads the link that was shared to the app, on the device, and goes to its page or says why there is none. */
export function SharedLink() {
  const t = useTranslations('share')
  const submit = useTranslations('submit')
  const router = useRouter()
  const [outcome, setOutcome] = React.useState<Outcome>()
  const isStarted = React.useRef(false)

  // Not a query of TanStack's: nothing is asked twice here, and it would put a copy of the library on this page alone.
  React.useEffect(() => {
    // Once: the link is gone when it has been read.
    if (!isStarted.current) {
      isStarted.current = true
      open().then(setOutcome, () => setOutcome({ kind: 'failed' }))
    }
  }, [])

  const path = outcome?.kind === 'found' ? outcome.path : undefined

  React.useEffect(() => {
    if (path !== undefined) {
      router.replace(path)
    }
  }, [path, router])

  const words = {
    looking: { title: t('lookingTitle'), body: t('lookingBody') },
    nothing: { title: t('nothingTitle'), body: t('nothingBody') },
    unlisted: { title: t('unlistedTitle'), body: t('unlistedBody') },
    failed: { title: t('failedTitle'), body: t('failedBody') }
  }[outcome === undefined || outcome.kind === 'found' ? 'looking' : outcome.kind]
  const isUnlisted = outcome?.kind === 'unlisted'

  return (
    <>
      <div aria-live='polite'>
        <h1 className='mt-6 text-large-title font-bold'>{words.title}</h1>
        <p className='mt-1 text-body text-muted-foreground'>{words.body}</p>
      </div>
      {outcome === undefined || path !== undefined ? null : (
        <div className='mt-6 flex flex-wrap justify-center gap-3'>
          {isUnlisted ? (
            <IntentLink
              href='/sources?submit=true'
              className={buttonVariants({
                variant: 'filled',
                size: 'lg',
                className: 'relative after:absolute after:-inset-1'
              })}
            >
              {submit('title')}
            </IntentLink>
          ) : null}
          <IntentLink
            href='/sources'
            className={buttonVariants({
              variant: isUnlisted ? 'outline' : 'filled',
              size: 'lg',
              className: 'relative after:absolute after:-inset-1'
            })}
          >
            {t('browse')}
          </IntentLink>
        </div>
      )}
    </>
  )
}
