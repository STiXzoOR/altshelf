import { getConfig } from '@testing-library/react'
import { expect, it } from 'vitest'

it('waits long enough for a sheet, whose code is loaded when it is first opened', () => {
  expect(getConfig().asyncUtilTimeout).toBe(4000)
})

it('knows a hidden element from a shown one, which is how a popup finds what to focus first', () => {
  document.body.innerHTML = `
    <button>shown</button>
    <button hidden>hidden</button>
    <div style="display: none"><button>inside</button></div>
    <div style="visibility: hidden"><button>unseen</button></div>
  `
  const [shown, hidden, inside, unseen] = document.querySelectorAll('button')

  expect(shown?.checkVisibility({ visibilityProperty: true })).toBe(true)
  expect(hidden?.checkVisibility()).toBe(false)
  expect(inside?.checkVisibility()).toBe(false)
  expect(unseen?.checkVisibility()).toBe(true)
  expect(unseen?.checkVisibility({ visibilityProperty: true })).toBe(false)
  expect(document.createElement('button').checkVisibility()).toBe(false)
})
