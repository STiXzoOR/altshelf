import { isValidElement } from 'react'
import { render, screen } from '@testing-library/react'
import { Separator } from '@ui-sdk/react/separator'
import { describe, expect, it } from 'vitest'
import { slotted } from '@altshelf/ui/lib/slot'

describe('slotted', () => {
  it('names a UI SDK part as this package does', () => {
    render(<Separator render={slotted('div', 'item-separator', undefined)} />)

    expect(screen.getByRole('separator')).toHaveAttribute('data-slot', 'item-separator')
  })

  it('leaves a name the caller’s own element already has', () => {
    render(<Separator render={slotted('div', 'separator', <hr data-slot='rule' />)} />)

    expect(screen.getByRole('separator')).toHaveAttribute('data-slot', 'rule')
  })

  it('names what a render function returns', () => {
    render(
      <Separator
        render={slotted('div', 'separator', (props) => (
          <hr {...props} />
        ))}
      />
    )

    expect(screen.getByRole('separator').tagName).toBe('HR')
    expect(screen.getByRole('separator')).toHaveAttribute('data-slot', 'separator')
  })

  it('is an element unless it was given a function, so a server component can pass it on', () => {
    expect(isValidElement(slotted('button', 'button', undefined))).toBe(true)
    expect(isValidElement(slotted('button', 'button', <a href='/apps'>Apps</a>))).toBe(true)
  })
})
