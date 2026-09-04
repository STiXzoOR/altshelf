'use client'

import * as React from 'react'
import dynamic from 'next/dynamic'
import { useLocale, useTranslations } from 'next-intl'
import { Home01Icon, LibraryIcon, News01Icon, Search01Icon, Settings01Icon } from '@hugeicons/core-free-icons'
import { useBoolean } from 'usehooks-ts'
import { Footer } from '@/components/storefront/footer'
import { NavBar } from '@/components/storefront/nav-bar'
import { StorefrontSidebar } from '@/components/storefront/sidebar'
import { TabBar } from '@/components/storefront/tab-bar'
import { useScrollCollapse } from '@/hooks/use-scroll-collapse'
import { localePath } from '@/i18n/paths'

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
  /**
   * The publisher's colour as the `--tint` pair, when the hero carries one, so the nav bar is tinted with it
   * (§19.6). Built on the server by `tintStyle` and handed in as a style: the pair needs the colour library, and
   * a client component that imported it would ship it to every reader.
   */
  tintStyle?: React.CSSProperties | undefined
  children: React.ReactNode
}

// Loaded when first opened rather than shipped with every page: a dialog with a drawer inside it is the heaviest
// thing in the chrome, and most readers never open it.
const SettingsSheet = dynamic(
  () => import('@/components/storefront/settings-sheet').then((module) => module.SettingsSheet),
  { ssr: false }
)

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

  const home = `/sources/${props.slug}`
  const items = [
    { href: home, label: nav('home'), icon: Home01Icon, current: props.section === 'home' },
    {
      href: `${home}/apps`,
      label: nav('apps'),
      icon: Search01Icon,
      current: props.section === 'apps',
      badge: t('appCount', { count: props.appCount })
    },
    // The directory itself is milestone 5's page. The tab belongs to the hub shell (§7.9) and is listed here so
    // the shell is complete rather than grown a section at a time.
    { href: '/sources', label: nav('sources'), icon: LibraryIcon },
    { href: `${home}/news`, label: nav('news'), icon: News01Icon, current: props.section === 'news' }
  ]

  return (
    <div data-slot='storefront-chrome' style={props.tintStyle}>
      <StorefrontSidebar
        homeHref={home}
        name={props.sourceName}
        navLabel={nav('sections')}
        items={items}
        store={{ label: preferences('storeLabel'), options: storeOptions }}
        appearance={{ label: preferences('appearanceLabel'), options: appearanceOptions }}
        search={{
          label: nav('searchLabel'),
          placeholder: nav('searchPlaceholder'),
          action: localePath(locale, `${home}/apps`)
        }}
      >
        <div className='flex min-w-0 flex-1 flex-col'>
          <NavBar
            title={props.navTitle}
            collapsed={collapse.collapsed}
            tinted={props.tintStyle !== undefined}
            {...(props.backHref === undefined ? {} : { backHref: props.backHref, backLabel: nav('back') })}
          />

          {/* `pt-11` clears the fixed nav bar and `pb-24` the tab bar; both are phone-only, and both disappear at
            `lg` where the sidebar and the footer take over. */}
          <main id='main' className='flex-1 pt-11 pb-24 lg:pt-0 lg:pb-0'>
            {props.hero}
            <div ref={collapse.ref} aria-hidden='true' className='h-px' />
            {props.children}
          </main>

          <Footer note={t('footerNote')} />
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
          note={t('footerNote')}
        />
      ) : null}
    </div>
  )
}
