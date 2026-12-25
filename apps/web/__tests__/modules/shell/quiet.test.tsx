import { afterEach, describe, expect, it } from 'vitest'
import { isBusy } from '@/modules/shell/quiet'

afterEach(() => {
  document.body.replaceChildren()
})

describe('isBusy', () => {
  it('is false over a page that is only read', () => {
    document.body.innerHTML = '<main><button aria-haspopup="dialog" aria-expanded="false">Get</button></main>'

    expect(isBusy()).toBe(false)
  })

  it.each([
    ['a sheet or a dialog', '<div role="dialog"></div>'],
    ['a question', '<div role="alertdialog"></div>'],
    ['a menu', '<div role="menu"></div>'],
    ['a press on Get that waits', '<button data-slot="get-button" aria-busy="true"></button>'],
    ['a panel on its way', '<button aria-haspopup="dialog" aria-expanded="true"></button>'],
    ['a toast', '<ol><li data-slot="toast"></li></ol>']
  ])('is true under %s', (_, markup) => {
    document.body.innerHTML = markup

    expect(isBusy()).toBe(true)
  })

  it('is false once that has closed and is only kept', () => {
    document.body.innerHTML = '<div role="dialog" hidden></div>'

    expect(isBusy()).toBe(false)
  })

  it('is true while somebody types', () => {
    document.body.innerHTML = '<input type="search">'
    document.querySelector('input')?.focus()

    expect(isBusy()).toBe(true)
  })
})
