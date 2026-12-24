'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useDeviceClass } from '@altshelf/ui/hooks/use-device-class'
import { IntentLink } from '@/components/storefront/intent-link'
import { SECTION_LINK } from '@/components/storefront/section-link-style'
import { useRouter } from '@/i18n/navigation'
import type { VersionEntry } from '@/modules/storefront/version-list'

/**
 * Version History, beside What's New: a link to the page with the list, which a desktop reads over the app's page.
 *
 * The dialog and its list come when a pointer or the focus reaches the link, or with the press. A press with a key held,
 * one before the page is ready and one that cannot have the list, or not soon, all lead to the page. It is no intercepting route: Next
 * matches those against the address as it was sent, before the store is added to it (ADR 0048).
 */
interface VersionHistoryProps {
  href: string
  /** The section it stands in, which its name ends with. */
  section: string
  /** The app's bundle id. Never rendered. */
  app: string
  /** The source whose copy it is, on that source's page. Without it the list is the recommended copy's. */
  sourceSlug?: string | undefined
  /** Whose history it is, under the dialog's title. */
  description: string
}

interface History {
  Overlay: typeof import('@/components/storefront/versions-overlay').VersionsOverlay
  List: typeof import('@/modules/storefront/version-list').VersionList
  versions: readonly VersionEntry[]
}

async function loadHistory(app: string, sourceSlug: string | undefined): Promise<History> {
  const query = new URLSearchParams({ app, ...(sourceSlug === undefined ? {} : { source: sourceSlug }) })
  const [response, overlay, list] = await Promise.all([
    fetch(`/api/versions?${query}`),
    import('@/components/storefront/versions-overlay'),
    import('@/modules/storefront/version-list')
  ])
  if (!response.ok) {
    throw new Error(`the versions answered ${response.status}`)
  }
  const body = (await response.json()) as { versions: VersionEntry[] }

  return { Overlay: overlay.VersionsOverlay, List: list.VersionList, versions: body.versions }
}

/** How long a press waits for the list, and the script that shows it, before it leads to the page as any link does. */
const PATIENCE_MS = 3000

const patience = () => new Promise<null>((resolve) => setTimeout(resolve, PATIENCE_MS, null))

const hasKeyHeld = (event: React.MouseEvent): boolean =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey

export function VersionHistory(props: VersionHistoryProps) {
  const t = useTranslations('source')
  const router = useRouter()
  const isDesktop = useDeviceClass() === 'desktop'
  const linkRef = React.useRef<HTMLAnchorElement | null>(null)
  const asked = React.useRef<Promise<History | null>>(null)
  const [history, setHistory] = React.useState<History>()
  const [isOpen, setIsOpen] = React.useState(false)
  const [isAsking, setIsAsking] = React.useState(false)

  const load = (): Promise<History | null> => {
    asked.current ??= loadHistory(props.app, props.sourceSlug).catch(() => {
      // Asked for again by the next press.
      asked.current = null
      return null
    })
    return asked.current
  }

  async function open(link: HTMLAnchorElement): Promise<void> {
    linkRef.current = link
    setIsAsking(true)
    const loaded = await Promise.race([load(), patience()])
    setIsAsking(false)
    // The reader may have left for another page while it loaded.
    if (!link.isConnected) {
      return
    }
    if (loaded === null) {
      asked.current = null
      router.push(props.href)
      return
    }
    setHistory(loaded)
    setIsOpen(true)
  }

  return (
    <>
      <IntentLink
        data-slot='section-header-link'
        href={props.href}
        className={SECTION_LINK}
        aria-busy={isAsking || undefined}
        onIntent={isDesktop ? () => void load() : undefined}
        onClick={(event) => {
          if (isDesktop && !hasKeyHeld(event)) {
            event.preventDefault()
            if (!isAsking) {
              void open(event.currentTarget)
            }
          }
        }}
      >
        {t('versionHistory')} <span className='sr-only'>{props.section}</span>
      </IntentLink>
      {history === undefined ? null : (
        <history.Overlay
          open={isOpen}
          onOpenChange={setIsOpen}
          title={t('versionHistory')}
          description={props.description}
          closeLabel={t('close')}
          opener={() => linkRef.current}
        >
          <history.List versions={history.versions} level={3} />
        </history.Overlay>
      )}
    </>
  )
}
