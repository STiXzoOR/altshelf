'use client'

import type * as React from 'react'
import { Home01Icon, LibraryIcon, News01Icon, Search01Icon, Settings01Icon } from '@hugeicons/core-free-icons'
import { useBoolean } from 'usehooks-ts'
import { Footer } from '@/components/storefront/footer'
import { NavBar } from '@/components/storefront/nav-bar'
import { SettingsSheet } from '@/components/storefront/settings-sheet'
import { StorefrontSidebar } from '@/components/storefront/sidebar'
import { TabBar } from '@/components/storefront/tab-bar'
import { useScrollCollapse } from '@/hooks/use-scroll-collapse'
import { formatAppCount } from '@/modules/shell/locale'
import { APPEARANCE_LABELS, NAV, STORE_LABELS, STOREFRONT } from '@/modules/storefront/copy'

/**
 * The chrome around every page of one source's storefront.
 *
 * It is one client component rather than several because the three pieces share one fact: whether the large title
 * has scrolled away. The nav bar takes the title over when it has, and the observer that decides is a hook, so the
 * sentinel and the bar have to sit inside the same boundary. `hero` exists for exactly that — the page hands its
 * large title in, and the sentinel goes directly under it.
 *
 * Everything below the sentinel stays a server component. `children` is rendered on the server and passed through,
 * so composing a page inside this costs nothing in the browser bundle.
 */
type Section = 'home' | 'apps' | 'news'

interface StorefrontChromeProps {
  slug: string
  /** The publisher's name, which is the sidebar's lockup. */
  sourceName: string
  appCount: number
  section: Section
  /** What the nav bar says once the large title has gone. */
  navTitle: string
  /** Where back goes. Omitted at the top of a section, where there is no back. */
  backHref?: string
  /** The large title block, above the fold and above the sentinel. */
  hero: React.ReactNode
  children: React.ReactNode
}

const STORE_OPTIONS = [
  { value: 'all', label: STORE_LABELS.all },
  { value: 'pal', label: STORE_LABELS.pal },
  { value: 'classic', label: STORE_LABELS.classic },
  { value: 'sidestore', label: STORE_LABELS.sidestore }
] as const

const APPEARANCE_OPTIONS = [
  { value: 'system', label: APPEARANCE_LABELS.system },
  { value: 'light', label: APPEARANCE_LABELS.light },
  { value: 'dark', label: APPEARANCE_LABELS.dark }
] as const

export function StorefrontChrome(props: StorefrontChromeProps) {
  const settings = useBoolean(false)
  const collapse = useScrollCollapse()

  const home = `/sources/${props.slug}`
  const items = [
    { href: home, label: NAV.home, icon: Home01Icon, current: props.section === 'home' },
    {
      href: `${home}/apps`,
      label: NAV.apps,
      icon: Search01Icon,
      current: props.section === 'apps',
      badge: formatAppCount(props.appCount)
    },
    // The directory itself is milestone 5's page. The tab belongs to the hub shell (§7.9) and is listed here so
    // the shell is complete rather than grown a section at a time.
    { href: '/sources', label: NAV.sources, icon: LibraryIcon },
    { href: `${home}/news`, label: NAV.news, icon: News01Icon, current: props.section === 'news' }
  ]

  return (
    <div data-slot='storefront-chrome'>
      <StorefrontSidebar
        homeHref={home}
        name={props.sourceName}
        navLabel={NAV.sections}
        items={items}
        store={{ label: STOREFRONT.storeLabel, options: STORE_OPTIONS }}
        appearance={{ label: STOREFRONT.appearanceLabel, options: APPEARANCE_OPTIONS }}
      >
        <div className='flex min-w-0 flex-1 flex-col'>
          <NavBar
            title={props.navTitle}
            collapsed={collapse.collapsed}
            {...(props.backHref === undefined ? {} : { backHref: props.backHref, backLabel: NAV.back })}
          />

          {/* `pt-11` clears the fixed nav bar and `pb-24` the tab bar; both are phone-only, and both disappear at
            `lg` where the sidebar and the footer take over. */}
          <main id='main' className='flex-1 pt-11 pb-24 lg:pt-0 lg:pb-0'>
            {props.hero}
            <div ref={collapse.ref} aria-hidden='true' className='h-px' />
            {props.children}
          </main>

          <Footer note={STOREFRONT.footerNote} />
        </div>
      </StorefrontSidebar>

      <TabBar
        label={NAV.primary}
        items={items}
        settings={{ label: NAV.settings, icon: Settings01Icon, onOpen: settings.setTrue }}
      />

      <SettingsSheet
        open={settings.value}
        onOpenChange={settings.setValue}
        title={NAV.settings}
        appearance={{ label: STOREFRONT.appearanceLabel, options: APPEARANCE_OPTIONS }}
        note={STOREFRONT.footerNote}
      />
    </div>
  )
}
