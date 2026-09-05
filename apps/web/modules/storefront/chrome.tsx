'use client'

import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import {
  Home01Icon,
  LibraryIcon,
  News01Icon,
  Search01Icon,
  Settings01Icon,
  Store01Icon
} from '@hugeicons/core-free-icons'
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
import { STORE_ICONS } from '@/modules/shell/store-icons'
import { REPOSITORY } from '@/modules/storefront/report'

/**
 * The chrome around every page of one source's storefront, inside the hub.
 *
 * The hub stays the hub. A developer page on the App Store never replaces the App Store's own sidebar, and a
 * reader who opened a source from the directory could not see where they were once the lockup, the search and
 * every section had become the source's. So the sidebar keeps AltShelf's lockup and its four sections, with
 * Sources current, and lists the source's own pages as a group named for it underneath; the tab bar is the hub's;
 * and the phone's nav bar offers a way back — to the directory from the source's front, and to wherever the page
 * says from its inner pages — as a pushed page has on iOS. The search under the lockup still searches this
 * source's apps, because that is what a reader inside a source is most likely looking for.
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
  /** The publisher's name, which names the source's group in the sidebar. */
  sourceName: string
  appCount: number
  section: Section
  /** What the nav bar says once the large title has gone. */
  navTitle: string
  /** Where back goes. On the source's front, the directory. */
  backHref?: string
  /** The large title block, above the fold and above the sentinel. */
  hero: React.ReactNode
  /**
   * The publisher's colour as the `--tint` pair, when the hero carries one, so the nav bar is tinted with it
   * (§19.6). Built on the server by `tintStyle` and handed in as a style: the pair needs the colour library, and
   * a client component that imported it would ship it to every reader.
   */
  tintStyle?: React.CSSProperties | undefined
  children: React.ReactNode
}

export function StorefrontChrome(props: StorefrontChromeProps) {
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

  // §7.1 fixes the hub's destinations. Inside a source the reader is in Sources.
  const items = [
    { href: '/', label: nav('home'), icon: Home01Icon },
    { href: '/apps', label: nav('apps'), icon: Search01Icon },
    { href: '/sources', label: nav('sources'), icon: LibraryIcon, current: true },
    { href: '/news', label: nav('news'), icon: News01Icon }
  ]

  const home = `/sources/${props.slug}`
  const sections = {
    label: props.sourceName,
    items: [
      { href: home, label: nav('sourceHome'), icon: Store01Icon, current: props.section === 'home' },
      {
        href: `${home}/apps`,
        label: nav('apps'),
        icon: Search01Icon,
        current: props.section === 'apps',
        badge: t('appCount', { count: props.appCount })
      },
      { href: `${home}/news`, label: nav('news'), icon: News01Icon, current: props.section === 'news' }
    ]
  }

  return (
    <div data-slot='storefront-chrome' style={props.tintStyle}>
      <StorefrontSidebar
        homeHref='/'
        name='AltShelf'
        navLabel={nav('sections')}
        items={items}
        sections={sections}
        store={storeMenu}
        appearance={{ label: preferences('appearanceLabel'), options: appearanceOptions }}
        search={{
          label: nav('searchLabel'),
          placeholder: nav('searchPlaceholder'),
          action: localePath(locale, `${home}/apps`),
          path: `${home}/apps`
        }}
      >
        <div className='flex min-w-0 flex-1 flex-col'>
          <NavBar
            title={props.navTitle}
            collapsed={collapse.collapsed}
            tinted={props.tintStyle !== undefined}
            backHref={props.backHref ?? '/sources'}
            backLabel={nav('back')}
          />

          {/* `pt-11` clears the fixed nav bar and `pb-24` the tab bar; both are phone-only, and both disappear at
            `sm` where the sidebar and the footer take over. */}
          <main id='main' className='flex-1 pt-11 pb-24 sm:pt-0 sm:pb-0'>
            {props.hero}
            <div ref={collapse.ref} aria-hidden='true' className='h-px' />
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
