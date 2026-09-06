'use client'

import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Home01Icon, LibraryIcon, News01Icon, Search01Icon } from '@hugeicons/core-free-icons'
import { Footer } from '@/components/storefront/footer'
import { MenuBar } from '@/components/storefront/menu-bar'
import { StorefrontSidebar } from '@/components/storefront/sidebar'
import { LOCALE_NAMES } from '@/i18n/names'
import { usePathname } from '@/i18n/navigation'
import { localePath } from '@/i18n/paths'
import { routing } from '@/i18n/routing'
import { CATEGORY_ITEMS, categoryKey } from '@/modules/hub/categories'
import { STORE_ICONS } from '@/modules/shell/store-icons'
import { REPOSITORY } from '@/modules/storefront/report'

/**
 * The chrome around every page of the hub itself.
 *
 * A sibling of `StorefrontChrome` rather than a wrapper around it. That one renders one source's sections inside
 * that source; this one renders the site's, and a page is inside exactly one of them. §7.1 fixes the
 * destinations: Today, Apps, Sources and News; the store and the appearance live in the sidebar.
 *
 * The phone chrome is the website's (§20.5, Task 31): the menu bar with the wordmark, and the same sidebar as a
 * drawer behind its hamburger. There is no tab bar and no nav bar, as there is none on `apps.apple.com`.
 */
type Section = 'home' | 'apps' | 'sources' | 'news'

interface HubChromeProps {
  /** Which of the four destinations the page is inside. Omitted on a page outside every one — About — where
   *  nothing is lit, as apps.apple.com lights nothing on a page that is not one of its sections. */
  section?: Section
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
  children: React.ReactNode
}

export function HubChrome(props: HubChromeProps) {
  const nav = useTranslations('hub')
  const preferences = useTranslations('settings')
  const t = useTranslations('source')
  const words = useTranslations('app')
  const locale = useLocale()
  const pathname = usePathname()

  // The App Store's footer rows (§20.5): every locale this deployment serves, as the same page in that language,
  // and the site's own links.
  const footerLocales = routing.locales.map((code) => ({
    label: LOCALE_NAMES[code],
    href: pathname,
    locale: code,
    current: code === locale
  }))
  const footerLinks = [
    { label: nav('about'), href: '/about' },
    { label: nav('footerGithub'), href: REPOSITORY, external: true }
  ]

  const categories = {
    label: nav('categories'),
    items: CATEGORY_ITEMS.map((category) => ({
      href: `/categories/${category.id}`,
      label: words(categoryKey(category.id)),
      icon: category.icon,
      current: props.category === category.id
    }))
  }

  const storeOptions = [
    { value: 'all', label: preferences('storeAll'), icon: STORE_ICONS.all },
    { value: 'pal', label: preferences('storePal'), icon: STORE_ICONS.pal },
    { value: 'classic', label: preferences('storeClassic'), icon: STORE_ICONS.classic },
    { value: 'sidestore', label: preferences('storeSidestore'), icon: STORE_ICONS.sidestore }
  ] as const

  // The sidebar's lockup reads "AltShelf for <store>" (§20.5), so the first option needs words that follow "for":
  // "every store" rather than the sheet's segment "All".
  const storeMenu = {
    label: preferences('storeLabel'),
    connective: preferences('storeConnective'),
    options: storeOptions.map((option) =>
      option.value === 'all' ? { ...option, label: preferences('storeAny') } : option
    )
  }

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

  const sidebar = {
    homeHref: '/',
    name: 'AltShelf',
    navLabel: nav('sections'),
    items,
    store: storeMenu,
    appearance: { label: preferences('appearanceLabel'), options: appearanceOptions },
    search: {
      label: nav('searchLabel'),
      placeholder: nav('searchPlaceholder'),
      action: localePath(locale, '/apps'),
      path: '/apps'
    },
    categories
  }

  return (
    <div data-slot='hub-chrome' style={props.tintStyle}>
      <StorefrontSidebar {...sidebar}>
        <div className='flex min-w-0 flex-1 flex-col'>
          <MenuBar
            menuLabel={nav('menu')}
            homeHref='/'
            name='AltShelf'
            drawer={<StorefrontSidebar {...sidebar} variant='drawer' />}
          />

          {/* Positioned and isolated, so the ambient background behind a hero carousel measures itself against the
              column and its negative z-index stays under the column's content. */}
          <main id='main' className='relative isolate flex-1'>
            {props.hero}
            {props.children}
          </main>

          <Footer
            note={t('footerNote')}
            localesLabel={nav('footerLocales')}
            locales={footerLocales}
            linksLabel={nav('footerLinks')}
            links={footerLinks}
          />
        </div>
      </StorefrontSidebar>
    </div>
  )
}
