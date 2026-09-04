'use client'

import type * as React from 'react'
import { useTranslations } from 'next-intl'
import { Home01Icon, LibraryIcon, News01Icon, Search01Icon, Settings01Icon } from '@hugeicons/core-free-icons'
import { useBoolean } from 'usehooks-ts'
import { Footer } from '@/components/storefront/footer'
import { SettingsSheet } from '@/components/storefront/settings-sheet'
import { StorefrontSidebar } from '@/components/storefront/sidebar'
import { TabBar } from '@/components/storefront/tab-bar'

/**
 * The chrome around every page of the hub itself.
 *
 * A sibling of `StorefrontChrome` rather than a wrapper around it. That one renders one source's sections inside
 * that source; this one renders the site's, and a page is inside exactly one of them. §7.1 fixes the
 * destinations: Home, Apps, Sources, News and Settings.
 *
 * Settings is a sheet rather than a page, so it is a button here as it is there — a link would promise a route
 * that does not exist.
 *
 * There is no nav bar. The storefront's exists to take over a source's large title as it scrolls away; a hub page
 * is a section of the site rather than a page inside something, so it has nothing to take over.
 */
type Section = 'home' | 'apps' | 'sources' | 'news'

interface HubChromeProps {
  section: Section
  children: React.ReactNode
}

export function HubChrome(props: HubChromeProps) {
  const settings = useBoolean(false)
  const nav = useTranslations('hub')
  const preferences = useTranslations('settings')
  const t = useTranslations('source')

  const storeOptions = [
    { value: 'all', label: preferences('storeAll') },
    { value: 'pal', label: preferences('storePal') },
    { value: 'classic', label: preferences('storeClassic') },
    { value: 'sidestore', label: preferences('storeSidestore') }
  ] as const

  const appearanceOptions = [
    { value: 'system', label: preferences('appearanceSystem') },
    { value: 'light', label: preferences('appearanceLight') },
    { value: 'dark', label: preferences('appearanceDark') }
  ] as const

  const items = [
    { href: '/', label: nav('home'), icon: Home01Icon, current: props.section === 'home' },
    { href: '/apps', label: nav('apps'), icon: Search01Icon, current: props.section === 'apps' },
    { href: '/sources', label: nav('sources'), icon: LibraryIcon, current: props.section === 'sources' },
    { href: '/news', label: nav('news'), icon: News01Icon, current: props.section === 'news' }
  ]

  return (
    <div data-slot='hub-chrome'>
      <StorefrontSidebar
        homeHref='/'
        name='AltShelf'
        navLabel={nav('sections')}
        items={items}
        store={{ label: preferences('storeLabel'), options: storeOptions }}
        appearance={{ label: preferences('appearanceLabel'), options: appearanceOptions }}
      >
        <div className='flex min-w-0 flex-1 flex-col'>
          {/* `pb-24` clears the tab bar, which is phone-only and disappears at `lg` where the footer takes over. */}
          <main id='main' className='flex-1 pb-24 lg:pb-0'>
            {props.children}
          </main>

          <Footer note={t('footerNote')} />
        </div>
      </StorefrontSidebar>

      <TabBar
        label={nav('primary')}
        items={items}
        settings={{ label: nav('settings'), icon: Settings01Icon, onOpen: settings.setTrue }}
      />

      <SettingsSheet
        open={settings.value}
        onOpenChange={settings.setValue}
        title={nav('settings')}
        appearance={{ label: preferences('appearanceLabel'), options: appearanceOptions }}
        note={t('footerNote')}
      />
    </div>
  )
}
