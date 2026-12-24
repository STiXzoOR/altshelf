'use client'

import * as React from 'react'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { useQuery } from '@tanstack/react-query'
import type { StoreId, Trust } from '@altshelf/constants/catalog'
import { ResponsivePopoverContent } from '@altshelf/ui/components/responsive-popover-content'
import { AppIcon } from '@/components/storefront/app-icon'
import type { GetEngine, GetPanelProps, GetRequest } from '@/components/storefront/get-flow'
import { ComputerPanel, GetHead, GetWaiting, StoreChoice, Warning } from '@/components/storefront/get-panel'
import { SourceIcon } from '@/components/storefront/source-icon'
import { useStore } from '@/hooks/use-store'
import { getPathname } from '@/i18n/navigation'
import { formatSize } from '@/i18n/size'
import { confirmCopy } from '@/lib/confirm-copy'
import { sayOpening } from '@/lib/say-opening'
import { siteUrl } from '@/lib/site'
import { getQueryClient } from '@/modules/hub/query-client'
import { STORE_NAME_KEYS } from '@/modules/shell/store-names'
import {
  copyFor,
  fileOf,
  type GetCopy,
  hasRefusedCopy,
  linkFor,
  recommendedOf,
  type ResolvedTarget,
  storesOf
} from '@/modules/storefront/get-links'
import { targetQuery } from '@/modules/storefront/get-target'

/** What happens to an app in each. */
const LINE_KEYS = {
  pal: 'palLine',
  classic: 'classicLine',
  sidestore: 'sidestoreLine',
  feather: 'featherLine',
  livecontainer: 'livecontainerLine'
} as const satisfies Readonly<Record<StoreId, string>>

const TRUST_KEYS = {
  official: 'trustOfficial',
  developer: 'trustDeveloper',
  community: 'trustCommunity',
  unverified: 'trustUnverified'
} as const satisfies Readonly<Record<Trust, string>>

/** Half of all sources call themselves one, and "the Quantum Source source" says it twice. */
const NAMES_ITSELF = /source|repo|quelle/i

interface PanelIconProps {
  resolved: ResolvedTarget
}

function PanelIcon(props: PanelIconProps) {
  const notices = useTranslations('notices')
  const head = props.resolved
  const icon = head.iconUrl === undefined ? {} : { iconUrl: head.iconUrl }

  if (head.kind === 'source') {
    return (
      <SourceIcon
        source={{
          slug: '',
          name: head.name,
          trust: head.trust,
          flags: [],
          health: 'healthy',
          appCount: head.appCount,
          // Its initial alone for a mature one, whose picture has no blur to lift.
          ...(head.sensitive === true ? {} : icon)
        }}
      />
    )
  }
  return (
    <AppIcon
      app={{
        bundleId: '',
        name: head.name,
        labels: [],
        ...icon,
        ...(head.sensitive === true ? { sensitive: true } : {})
      }}
      size='card'
      revealLabel={notices('reveal')}
    />
  )
}

/** The panel, in whichever shell the page opened, written from what it was opened for. */
function GetPanel(props: GetPanelProps) {
  const t = useTranslations('get')

  return (
    <ResponsivePopoverContent<GetRequest>
      closeLabel={t('close')}
      align='start'
      sideOffset={10}
      // In the middle of the head's icon, 52 on a sheet and an iPad and 40 on a desktop.
      closeClassName='top-8.5 end-5 bg-clip-border tablet:top-7.25 tablet:end-5.75 desktop:top-5.75 desktop:end-5.75'
      className='w-[min(380px,calc(100vw-48px))] gap-3.5 p-5'
    >
      {(state) => (state.payload === undefined ? null : <Inside {...props} request={state.payload} />)}
    </ResponsivePopoverContent>
  )
}

interface InsideProps extends GetPanelProps {
  request: GetRequest
}

/** What it is about, then what the reader's device can do with it. */
function Inside(props: InsideProps) {
  const t = useTranslations('get')
  const target = props.request.target
  const query = useQuery({
    ...targetQuery(target),
    enabled: props.request.resolved === undefined,
    // A press that failed has opened this to say so. It asks again when the reader does.
    retryOnMount: false
  })
  const resolved = props.request.resolved ?? query.data
  const isDesktop = props.device === 'desktop'
  const title = t(target.kind === 'source' ? 'addTitle' : isDesktop ? 'scanTitle' : 'title', { name: target.name })

  if (resolved === undefined) {
    return (
      <>
        <GetHead title={title} />
        <GetWaiting
          words={{ loading: t('loading'), failed: t('failed'), retry: t('retry') }}
          hasFailed={query.isError && !query.isFetching}
          onRetry={() => void query.refetch()}
        />
      </>
    )
  }

  return isDesktop ? (
    <OnComputer title={title} resolved={resolved} />
  ) : (
    <OnDevice key={resolved.pagePath} title={title} resolved={resolved} onOpen={props.onOpen} />
  )
}

interface KnownProps {
  title: string
  resolved: ResolvedTarget
}

interface OnDeviceProps extends KnownProps, Pick<GetPanelProps, 'onOpen'> {}

interface Facts {
  detailOf: (resolved: ResolvedTarget, copy: GetCopy | null) => string
  footnoteOf: (resolved: ResolvedTarget, copy: GetCopy | null) => string
}

/** The words that say what a target is and where it comes from. */
function useFacts(): Facts {
  const t = useTranslations('get')
  const app = useTranslations('app')
  const source = useTranslations('source')
  const format = useFormatter()

  return {
    detailOf: (resolved, copy) =>
      (resolved.kind === 'source'
        ? [source(TRUST_KEYS[resolved.trust]), source('appCount', { count: resolved.appCount })]
        : [
            copy?.version === undefined ? '' : app('versionLabel', { version: copy.version }),
            copy?.size === undefined ? '' : formatSize(format, copy.size)
          ]
      )
        .filter(Boolean)
        .join(' · '),
    footnoteOf: (resolved, copy) => {
      if (resolved.kind === 'source' || copy === null) {
        return t('sourceFootnote')
      }
      return t(NAMES_ITSELF.test(copy.sourceName) ? 'footnoteNamed' : 'footnote', {
        name: resolved.name,
        source: copy.sourceName
      })
    }
  }
}

function OnDevice(props: OnDeviceProps) {
  const t = useTranslations('get')
  const names = useTranslations('app')
  const [own, setStore] = useStore()
  const [picked, setPicked] = React.useState<StoreId>()
  // Somebody who has a store is only here because it cannot install this one, and keeps it.
  const [isKept, setIsKept] = React.useState(own === 'all')
  const facts = useFacts()

  const resolved = props.resolved
  const stores = storesOf(resolved)
  const store = picked ?? stores.find((id) => id === own) ?? stores[0]
  const href = store === undefined ? null : linkFor(store, resolved)
  const copy = store === undefined || resolved.kind === 'source' ? null : copyFor(store, resolved)

  const only = stores.length === 1 ? stores[0] : undefined
  const warning =
    own === 'all' || stores.length === 0 || stores.includes(own)
      ? undefined
      : t(only === undefined ? 'misfit' : 'misfitOne', {
          name: resolved.name,
          store: names(STORE_NAME_KEYS[own]),
          only: only === undefined ? '' : names(STORE_NAME_KEYS[only])
        })

  function follow(to: StoreId, link: string): void {
    if (isKept) {
      setStore(to)
    }
    props.onOpen(to, link)
  }

  return (
    <>
      <GetHead
        title={props.title}
        detail={facts.detailOf(resolved, copy)}
        warning={warning}
        icon={<PanelIcon resolved={resolved} />}
      />
      {store === undefined || href === null ? (
        <Warning>{names(hasRefusedCopy(resolved) ? 'refused' : 'unavailable')}</Warning>
      ) : (
        <StoreChoice
          warning={warning}
          label={t(resolved.kind === 'app' ? 'installWith' : 'addTo')}
          options={stores.map((id) => ({
            store: id,
            name: names(STORE_NAME_KEYS[id]),
            line: t(resolved.kind === 'app' ? LINE_KEYS[id] : 'addLine')
          }))}
          value={store}
          onValueChange={setPicked}
          rememberLabel={t('remember')}
          isKept={isKept}
          onKeptChange={setIsKept}
          openLabel={t('open', { store: names(STORE_NAME_KEYS[store]) })}
          href={href}
          onOpen={() => follow(store, href)}
          footnote={facts.footnoteOf(resolved, copy)}
        />
      )}
    </>
  )
}

function OnComputer(props: KnownProps) {
  const t = useTranslations('get')
  const names = useTranslations('app')
  const format = useFormatter()
  const locale = useLocale()
  const facts = useFacts()
  const resolved = props.resolved
  const copy = recommendedOf(resolved)
  const file = fileOf(resolved)
  const stores = storesOf(resolved)
  const only = stores.length === 1 ? stores[0] : undefined
  // In the reader's language, which their phone may not be set to.
  const page = getPathname({ href: resolved.pagePath, locale })

  return (
    <>
      <GetHead title={props.title} detail={facts.detailOf(resolved, copy)} icon={<PanelIcon resolved={resolved} />} />
      <ComputerPanel
        codeSrc={`/api/qr?path=${encodeURIComponent(page)}`}
        scanTitle={t('scan')}
        scanLine={t(resolved.kind === 'app' ? 'scanLine' : 'scanLineAdd', {
          name: resolved.name,
          store: only === undefined ? t('anyInstaller') : names(STORE_NAME_KEYS[only])
        })}
        heading={t('onThisComputer')}
        file={
          file?.downloadUrl === undefined
            ? undefined
            : {
                href: file.downloadUrl,
                label: t('download'),
                line: [t('downloadLine'), file.size === undefined ? '' : formatSize(format, file.size)]
                  .filter(Boolean)
                  .join(' · ')
              }
        }
        copyLabel={t('copyLink')}
        copyLine={t('copyLine')}
        address={siteUrl(page)}
        onCopied={() => void confirmCopy(t('copied'))}
        footnote={facts.footnoteOf(resolved, copy)}
      />
    </>
  )
}

function prepare(request: GetRequest): void {
  if (request.resolved === undefined) {
    void getQueryClient().prefetchQuery(targetQuery(request.target))
  }
}

function linkOf(store: StoreId, request: GetRequest): string | null | Promise<string | null> {
  const client = getQueryClient()
  const query = targetQuery(request.target)
  const known = request.resolved ?? client.getQueryData(query.queryKey)

  return known === undefined
    ? client.fetchQuery(query).then(
        (resolved) => linkFor(store, resolved),
        () => null
      )
    : linkFor(store, known)
}

/** What the page's Gets load after the page. */
export const getEngine: GetEngine = { Panel: GetPanel, prepare, linkOf, sayOpening }
