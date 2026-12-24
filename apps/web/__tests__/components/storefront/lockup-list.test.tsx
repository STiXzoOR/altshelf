import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { CLIP, DELTA, LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import { LockupList } from '@/components/storefront/lockup-list'
import { render } from '../../helpers/render'

const list = () =>
  render(
    <LockupList
      listings={[DELTA, CLIP]}
      label='Utilities'
      getLabel='Get'
      hrefFor={(bundleId) => `/apps/${bundleId}`}
      labelWords={LABEL_WORDS}
    />
  )

/** Every app of a page that is a list, as rows: one column on a phone, two on an iPad and three on a desktop. */
describe('lockup-list', () => {
  it('is a named list of links to the apps', () => {
    list()
    const items = within(screen.getByRole('list', { name: 'Utilities' })).getAllByRole('listitem')

    expect(items).toHaveLength(2)
    expect(within(items[0] as HTMLElement).getByRole('link', { name: /Delta/ })).toHaveAttribute(
      'href',
      '/apps/com.rileytestut.Delta'
    )
  })

  it('has a Get of its own on every row, beside its link', () => {
    list()

    expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
      'Get Delta',
      'Get Clip'
    ])
    expect(document.querySelector('a button')).toBeNull()
  })

  it('lets a column shrink under a long name, so a phone never scrolls sideways', () => {
    list()

    for (const item of screen.getAllByRole('listitem')) {
      expect(item).toHaveClass('min-w-0')
    }
  })

  it('has no axe violations', async () => {
    const results = await axe(list().container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
