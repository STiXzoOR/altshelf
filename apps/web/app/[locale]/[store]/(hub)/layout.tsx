import type * as React from 'react'
import { hub } from '@/data/hub'
import { VisibleCategoriesProvider } from '@/modules/hub/visible-categories'
import { LastingTabBar } from '@/modules/shell/lasting-tab-bar'
import { OpenTabs } from '@/modules/shell/open-tabs'

interface HubLayoutProps {
  params: Promise<{ locale: string; store: string }>
  children: React.ReactNode
}

/**
 * What every page of the site shares: the categories its sidebar lists, and the tabs that stay open behind it.
 *
 * Counted over every store and not the path's, so the sidebar is the same whichever store a reader chooses. The chrome
 * itself stays with the page, which knows its section and its title.
 */
export default async function HubLayout(props: HubLayoutProps) {
  return (
    <VisibleCategoriesProvider categories={await hub().categories('all')}>
      <LastingTabBar>
        <OpenTabs>{props.children}</OpenTabs>
      </LastingTabBar>
    </VisibleCategoriesProvider>
  )
}
