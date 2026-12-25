import * as React from 'react'
import { renderToString } from 'react-dom/server'
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PageTop } from '@/components/storefront/page-top'

const RED = 'oklch(0.5 0.2 20)'
const top = () => getComputedStyle(document.documentElement).getPropertyValue('--page-top')

const appsShown = (isShown: boolean) => (
  <React.Activity mode={isShown ? 'visible' : 'hidden'}>
    <PageTop light={RED} dark={RED} />
  </React.Activity>
)

describe('the colour at a page’s very top', () => {
  it('is in the markup the server sends, for the first paint', () => {
    expect(renderToString(<PageTop light={RED} dark={RED} />)).toContain(`:root{--page-top:${RED}}`)
  })

  it('goes when the page is kept and hidden, and comes back with it', () => {
    const view = render(appsShown(true))
    expect(top()).toBe(RED)
    view.rerender(appsShown(false))
    expect(top()).toBe('')
    view.rerender(appsShown(true))
    expect(top()).toBe(RED)
  })
})
