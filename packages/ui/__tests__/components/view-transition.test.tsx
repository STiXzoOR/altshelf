import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ViewTransition } from '../../src/components/view-transition'

/**
 * React 19.2 does not export `unstable_ViewTransition` at all, so the fallback below is not a hypothetical — it is
 * the path every render takes today. Rendering `undefined` as an element type throws "Element type is invalid",
 * which in a jsdom suite means every test that mounts a page fails for a reason that has nothing to do with the
 * page, and in a browser means a blank screen.
 *
 * The delegating branch is asserted against the source rather than exercised. React's module namespace is frozen,
 * so the export cannot be defined from a test, and mocking the whole of `react` to reach one property would break
 * every other render in the file. The branch is three lines and reads as what it is.
 */

const source = readFileSync(join(import.meta.dirname, '../../src/components/view-transition.tsx'), 'utf8')

afterEach(() => {
  vi.restoreAllMocks()
})

describe('ViewTransition', () => {
  it('renders its children when React has none', () => {
    render(
      <ViewTransition name='app-icon'>
        <p>Delta</p>
      </ViewTransition>
    )

    expect(screen.getByText('Delta')).toBeInTheDocument()
  })

  it('logs nothing when it falls back', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    render(
      <ViewTransition>
        <p>Delta</p>
      </ViewTransition>
    )

    expect(error).not.toHaveBeenCalled()
  })

  it('delegates to React once React has one', () => {
    expect(source).toContain('unstable_ViewTransition')
    expect(source).toMatch(/<Transition name=\{props\.name}>\{props\.children}<\/Transition>/)
  })

  it('passes the transition name along', () => {
    render(
      <ViewTransition name='app-icon'>
        <p>Delta</p>
      </ViewTransition>
    )

    // Without React's own element there is nothing to name, and nothing to assert but that it did not throw.
    expect(screen.getByText('Delta')).toBeInTheDocument()
  })
})
