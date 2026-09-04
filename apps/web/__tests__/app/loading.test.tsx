import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import AppLoading from '@/app/[locale]/(hub)/apps/[bundleId]/loading'
import VersionsLoading from '@/app/[locale]/(hub)/apps/[bundleId]/versions/loading'
import BrowseLoading from '@/app/[locale]/(hub)/apps/loading'
import NewsLoading from '@/app/[locale]/(hub)/news/loading'
import SourceAppLoading from '@/app/[locale]/(hub)/sources/[slug]/apps/[bundleId]/loading'
import SourceVersionsLoading from '@/app/[locale]/(hub)/sources/[slug]/apps/[bundleId]/versions/loading'
import SourceAppsLoading from '@/app/[locale]/(hub)/sources/[slug]/apps/loading'
import SourceLoading from '@/app/[locale]/(hub)/sources/[slug]/loading'
import SourceNewsLoading from '@/app/[locale]/(hub)/sources/[slug]/news/loading'
import DirectoryLoading from '@/app/[locale]/(hub)/sources/loading'

/**
 * Every loading state holds the page's own layout while the page arrives (§19.9): a hero-shaped block where the
 * page opens with a hero, a title over a grid where it opens with a title. Rendered without a provider, because a
 * loading file streams before anything else and cannot depend on one.
 */
interface Shape {
  name: string
  Loading: () => React.ReactNode
  opens: 'hero' | 'title'
}

const SHAPES: readonly Shape[] = [
  { name: 'the browse page', Loading: BrowseLoading, opens: 'title' },
  { name: 'the canonical app page', Loading: AppLoading, opens: 'hero' },
  { name: 'the canonical version history', Loading: VersionsLoading, opens: 'title' },
  { name: 'the hub news', Loading: NewsLoading, opens: 'title' },
  { name: 'the directory', Loading: DirectoryLoading, opens: 'title' },
  { name: 'a source’s home', Loading: SourceLoading, opens: 'hero' },
  { name: 'a source’s apps', Loading: SourceAppsLoading, opens: 'title' },
  { name: 'a source’s app page', Loading: SourceAppLoading, opens: 'hero' },
  { name: 'a source’s version history', Loading: SourceVersionsLoading, opens: 'title' },
  { name: 'a source’s news', Loading: SourceNewsLoading, opens: 'title' }
]

describe('the loading states', () => {
  for (const shape of SHAPES) {
    it(`holds the layout of ${shape.name} with a ${shape.opens}`, () => {
      const view = render(<shape.Loading />)

      expect(view.container.querySelector(`[data-slot="loading-${shape.opens}"]`)).not.toBeNull()
      expect(view.container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(2)
      expect(view.container.textContent).toBe('')
    })
  }
})
