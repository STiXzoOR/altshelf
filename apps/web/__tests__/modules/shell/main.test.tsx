import * as React from 'react'
import { renderToString } from 'react-dom/server'
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Main } from '@/modules/shell/main'

const two = (shown: 'one' | 'two') => (
  <>
    {(['one', 'two'] as const).map((page) => (
      <React.Activity key={page} mode={page === shown ? 'visible' : 'hidden'}>
        <Main>{page}</Main>
      </React.Activity>
    ))}
  </>
)

describe('the page’s main part', () => {
  it('is what the skip link leads to, in the markup the server sends', () => {
    expect(renderToString(<Main>x</Main>)).toContain('id="main"')
  })

  it('is so for the page that is shown alone, of the tabs that are kept', () => {
    const view = render(two('one'))
    view.rerender(two('two'))
    expect([...document.querySelectorAll('#main')].map((main) => main.textContent)).toEqual(['two'])

    view.rerender(two('one'))
    expect([...document.querySelectorAll('#main')].map((main) => main.textContent)).toEqual(['one'])
  })
})
