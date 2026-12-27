'use client'

import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { InformationCircleIcon, Layers01Icon, News01Icon, Store01Icon } from '@hugeicons/core-free-icons'
import { Footer } from '@/components/storefront/footer'
import { OfflineBanner } from '@/components/storefront/offline-banner'
import { SidebarSettingsRow, StorefrontSidebar } from '@/components/storefront/sidebar'
import { SidebarPanel } from '@/components/storefront/sidebar-panel'
import { usePathname } from '@/i18n/navigation'
import { localePath } from '@/i18n/paths'
import { LANGUAGES } from '@/i18n/routing'
import { useCategoryGroup } from '@/modules/hub/visible-categories'
import { CONTENT_CLEARANCE } from '@/modules/shell/clearance'
import { KeepPage } from '@/modules/shell/kept-pages'
import { PageTabBar, useHoldBar } from '@/modules/shell/lasting-tab-bar'
import { Main } from '@/modules/shell/main'
import { Settings } from '@/modules/shell/settings'
import { useReturnedFocus } from '@/modules/shell/switch-focus'
import { hubTabs, SEARCH_HREF } from '@/modules/shell/tabs'
import { useStoreOptions } from '@/modules/shell/use-store-options'
import { REPOSITORY } from '@/modules/storefront/report'

/**
 * The chrome around every page of one source's storefront, inside the hub.
 *
 * The hub stays the hub. A developer page on the App Store never replaces the App Store's own sidebar, and a
 * reader who opened a source from the directory could not see where they were once the lockup, the search and
 * every section had become the source's. So the sidebar keeps AltShelf's lockup and its four destinations, with
 * Sources current, and lists the source's own pages as a group named for it underneath; the tab bars are the hub's.
 * The search under the lockup still searches this source's apps, because that is what a reader inside a source is most
 * likely looking for.
 *
 * The page stays a server component. `hero` and `children` are rendered on the server and passed through,
 * so composing a page inside this costs nothing in the browser bundle.
 */
type Section = 'home' | 'apps' | 'news'

interface StorefrontChromeProps {
  slug: string
  /** The publisher's name, which names the source's group in the sidebar. */
  sourceName: string
  appCount: number
  section: Section
  /** The large title block, above the fold. */
  hero: React.ReactNode
  /**
   * The publisher's colour as the `--tint` pair, when the hero carries one, for whatever the page draws in it
   * (§19.6). Built on the server by `tintStyle` and handed in as a style: the pair needs the colour library, and
   * a client component that imported it would ship it to every reader.
   */
  tintStyle?: React.CSSProperties | undefined
  children: React.ReactNode
}

export function StorefrontChrome(props: StorefrontChromeProps) {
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

  // Inside a source the reader is in Sources, whichever chrome says so.
  const tabs = hubTabs(nav, 'sources')
  const search = { href: SEARCH_HREF, label: nav('searchPlaceholder'), current: false }

  const home = `/sources/${props.slug}`
  const sections = {
    label: props.sourceName,
    items: [
      { href: home, label: nav('sourceHome'), icon: Store01Icon, current: props.section === 'home' },
      {
        href: `${home}/apps`,
        label: nav('apps'),
        icon: Layers01Icon,
        current: props.section === 'apps',
        badge: t('appCount', { count: props.appCount })
      },
      { href: `${home}/news`, label: nav('news'), icon: News01Icon, current: props.section === 'news' }
    ]
  }

  const categories = useCategoryGroup()

  const sidebar = {
    homeHref: '/',
    name: 'AltShelf',
    navLabel: nav('sections'),
    items: tabs,
    sections,
    store: {
      label: preferences('storeLabel'),
      connective: preferences('storeConnective'),
      options: stores,
      failed: get('failed')
    },
    guide: { href: '/guide', label: guide('title'), icon: InformationCircleIcon },
    settings: <Settings trigger={<SidebarSettingsRow label={preferences('title')} />} />,
    search: {
      label: nav('searchLabel'),
      placeholder: nav('searchPlaceholder'),
      action: localePath(locale, `${home}/apps`),
      path: `${home}/apps`
    },
    categories
  }

  return (
    <div data-slot='storefront-chrome' className='relative isolate bg-background' style={props.tintStyle}>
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
            <OfflineBanner message={nav('offlineBanner')} />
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
      <KeepPage />
    </div>
  )
}
