'use client'

import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { InformationCircleIcon } from '@hugeicons/core-free-icons'
import { Footer } from '@/components/storefront/footer'
import { OfflineBanner } from '@/components/storefront/offline-banner'
import { SidebarSettingsRow, StorefrontSidebar } from '@/components/storefront/sidebar'
import { SidebarPanel } from '@/components/storefront/sidebar-panel'
import { usePathname } from '@/i18n/navigation'
import { localePath } from '@/i18n/paths'
import { LANGUAGES } from '@/i18n/routing'
import { useSuggestions } from '@/modules/hub/use-suggestions'
import { useCategoryGroup } from '@/modules/hub/visible-categories'
import { CONTENT_CLEARANCE } from '@/modules/shell/clearance'
import { KeepPage } from '@/modules/shell/kept-pages'
import { PageTabBar, useHoldBar } from '@/modules/shell/lasting-tab-bar'
import { Main } from '@/modules/shell/main'
import { Settings } from '@/modules/shell/settings'
import { useReturnedFocus } from '@/modules/shell/switch-focus'
import { type HubTab, hubTabs, SEARCH_HREF } from '@/modules/shell/tabs'
import { useStoreOptions } from '@/modules/shell/use-store-options'
import { REPOSITORY } from '@/modules/storefront/report'

/**
 * The chrome around every page of the hub itself.
 *
 * A sibling of `StorefrontChrome` rather than a wrapper around it. That one renders one source's sections inside
 * that source; this one renders the site's, and a page is inside exactly one of them.
 *
 * There is one chrome for each class of device (redesign §4.1): a tab bar at an iPhone's foot, the same bar across an
 * iPad's top, and the sidebar on a desktop. All three are in the markup and CSS shows one, so no script decides which
 * and the first paint is already the reader's own.
 *
 * The root is the one stacking group, and nothing inside it makes another. The wash behind a page's top measures itself
 * against it, lies under everything in it, and so runs beneath the glass of the sidebar.
 */
interface HubChromeProps {
  /**
   * Which of the four destinations the page is inside, or Search, or the guide at the sidebar's foot. Omitted on a page
   * outside every one — About — where nothing is lit, as apps.apple.com lights nothing on a page that is not one of its
   * sections.
   */
  section?: HubTab | 'search' | 'guide'
  /** Which category the page is, when it is one: its row in the sidebar's Categories is lit, and nothing else. */
  category?: string | undefined
  /** The large title block, above the fold. */
  hero?: React.ReactNode
  /**
   * The publisher's colour as the `--tint` pair, when the hero carries one. Built on the server by `tintStyle` and
   * handed in as a style: the pair needs the colour library, and a client component that imported it would ship
   * it to every reader.
   */
  tintStyle?: React.CSSProperties | undefined
  /** The page that stands in for one never opened: it says in its own words that there is no network. */
  isOfflinePage?: boolean
  children: React.ReactNode
}

export function HubChrome(props: HubChromeProps) {
  const nav = useTranslations('hub')
  const preferences = useTranslations('settings')
  const guide = useTranslations('guide')
  const get = useTranslations('get')
  const t = useTranslations('source')
  const locale = useLocale()
  const pathname = usePathname()
  const stores = useStoreOptions()
  const holdBar = useHoldBar()
  useReturnedFocus()

  // The App Store's footer rows (§20.5): every locale this deployment serves, as the same page in that language,
  // and the site's own links.
  const footerLocales = LANGUAGES.map((language) => ({
    label: language.name,
    href: pathname,
    locale: language.locale,
    current: language.locale === locale
  }))
  const footerLinks = [
    { label: nav('about'), href: '/about' },
    { label: nav('footerGithub'), href: REPOSITORY, external: true }
  ]

  const categories = useCategoryGroup(props.category)

  // The page's tab. A category belongs to Apps, and in the sidebar its own row says which it is.
  const page = props.section === 'search' || props.section === 'guide' ? undefined : props.section
  const tabs = hubTabs(nav, props.category === undefined ? page : 'apps')
  const items = hubTabs(nav, props.category === undefined ? page : undefined)
  const search = { href: SEARCH_HREF, label: nav('searchPlaceholder'), current: props.section === 'search' }

  const sidebar = {
    homeHref: '/',
    name: 'AltShelf',
    navLabel: nav('sections'),
    items,
    store: {
      label: preferences('storeLabel'),
      connective: preferences('storeConnective'),
      options: stores,
      failed: get('failed')
    },
    guide: { href: '/guide', label: guide('title'), icon: InformationCircleIcon, current: props.section === 'guide' },
    settings: <Settings trigger={<SidebarSettingsRow label={preferences('title')} />} />,
    search: {
      label: nav('searchFieldLabel'),
      placeholder: nav('searchPlaceholder'),
      action: localePath(locale, '/apps'),
      path: '/apps',
      remembers: true,
      suggestions: useSuggestions()
    },
    categories
  }

  return (
    <div data-slot='hub-chrome' className='relative isolate bg-background' style={props.tintStyle}>
      <StorefrontSidebar {...sidebar}>
        <div className='flex min-w-0 flex-1 flex-col'>
          <PageTabBar
            placement='top'
            tabs={tabs}
            search={search}
            label={nav('tabs')}
            sidebarToggle={
              <SidebarPanel
                label={nav('sidebar')}
                toggleLabel={nav('sidebarShow')}
                closeLabel={preferences('close')}
                onInUse={holdBar}
              >
                <StorefrontSidebar {...sidebar} variant='panel' />
              </SidebarPanel>
            }
            className='hidden tablet:flex'
          />

          <Main className={CONTENT_CLEARANCE}>
            {props.hero}
            {props.isOfflinePage === true ? null : <OfflineBanner message={nav('offlineBanner')} />}
            {props.children}
          </Main>

          <Footer
            note={t('footerNote')}
            localesLabel={nav('footerLocales')}
            locales={footerLocales}
            linksLabel={nav('footerLinks')}
            links={footerLinks}
          />

          {/* Last in the document, so a reader reaches the page before the bar under it. */}
          <PageTabBar
            placement='bottom'
            tabs={tabs}
            search={search}
            label={nav('tabs')}
            className='hidden phone:flex'
          />
        </div>
      </StorefrontSidebar>
      <KeepPage isOfflinePage={props.isOfflinePage} />
    </div>
  )
}
