'use client'

import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Home01Icon, LibraryIcon, News01Icon, Search01Icon, Settings01Icon } from '@hugeicons/core-free-icons'
import { useBoolean } from 'usehooks-ts'
import { Footer } from '@/components/storefront/footer'
import { NavBar } from '@/components/storefront/nav-bar'
import { SettingsSheet } from '@/components/storefront/settings-sheet'
import { StorefrontSidebar } from '@/components/storefront/sidebar'
import { TabBar } from '@/components/storefront/tab-bar'
import { useScrollCollapse } from '@/hooks/use-scroll-collapse'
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
 * destinations: Home, Apps, Sources, News and Settings.
 *
 * Settings is a sheet rather than a page, so it is a button here as it is there — a link would promise a route
 * that does not exist.
 *
 * The nav bar is the storefront's, doing the same job (§19.6): a hub page hands its large title in as `hero`, the
 * sentinel goes directly under it, and the bar takes the title over on a phone once it has scrolled away. A page
 * that gives no title gets no bar, so nothing is ever announced twice. There is never a back control here: a hub
 * section is the top of something.
 */
type Section = 'home' | 'apps' | 'sources' | 'news'

interface HubChromeProps {
  /** Which of the four destinations the page is inside. Omitted on a page outside every one — About — where
   *  nothing is lit, as apps.apple.com lights nothing on a page that is not one of its sections. */
  section?: Section
  /** What the nav bar says once the large title has gone. With it, `hero` is expected too. */
  title?: string
  /** The large title block, above the fold and above the sentinel. */
  hero?: React.ReactNode
  /**
   * The publisher's colour as the `--tint` pair, when the hero carries one, so the nav bar is tinted with it
   * (§19.6). Built on the server by `tintStyle` and handed in as a style: the pair needs the colour library, and
   * a client component that imported it would ship it to every reader.
   */
  tintStyle?: React.CSSProperties | undefined
  children: React.ReactNode
}

export function HubChrome(props: HubChromeProps) {
  const settings = useBoolean(false)
  // The sheet is a dialog with a drawer and a positioning engine inside it, and it hydrates on every page
  // whether or not a reader opens it. It mounts the first time one does and stays for the close animation.
  const [settingsMounted, setSettingsMounted] = React.useState(false)
  const openSettings = () => {
    setSettingsMounted(true)
    settings.setTrue()
  }
  const collapse = useScrollCollapse()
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
      href: `/apps?category=${category.id}`,
      label: words(categoryKey(category.id)),
      icon: category.icon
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

  return (
    <div data-slot='hub-chrome' style={props.tintStyle}>
      <StorefrontSidebar
        homeHref='/'
        name='AltShelf'
        navLabel={nav('sections')}
        items={items}
        store={storeMenu}
        appearance={{ label: preferences('appearanceLabel'), options: appearanceOptions }}
        search={{
          label: nav('searchLabel'),
          placeholder: nav('searchPlaceholder'),
          action: localePath(locale, '/apps'),
          path: '/apps'
        }}
        categories={categories}
      >
        <div className='flex min-w-0 flex-1 flex-col'>
          {props.title === undefined ? null : (
            <NavBar title={props.title} collapsed={collapse.collapsed} tinted={props.tintStyle !== undefined} />
          )}

          {/* `pt-11` clears the fixed nav bar and `pb-24` the tab bar; both are phone-only, and both disappear at
            `sm` where the sidebar and the footer take over. */}
          <main
            id='main'
            className={props.title === undefined ? 'flex-1 pb-24 sm:pb-0' : 'flex-1 pt-11 pb-24 sm:pt-0 sm:pb-0'}
          >
            {props.hero}
            {props.hero === undefined ? null : <div ref={collapse.ref} aria-hidden='true' className='h-px' />}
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

      <TabBar
        label={nav('primary')}
        items={items}
        settings={{ label: nav('settings'), icon: Settings01Icon, onOpen: openSettings }}
      />

      {settingsMounted ? (
        <SettingsSheet
          open={settings.value}
          onOpenChange={settings.setValue}
          title={nav('settings')}
          appearance={{ label: preferences('appearanceLabel'), options: appearanceOptions }}
          store={{ label: preferences('storeLabel'), options: storeOptions }}
          note={t('footerNote')}
        />
      ) : null}
    </div>
  )
}
