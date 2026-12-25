import { renderToString } from 'react-dom/server'
import { renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useDeviceClass } from '@altshelf/ui/hooks/use-device-class'
import { stubScreen } from '@altshelf/vitest-config/match-media'

afterEach(() => {
  vi.unstubAllGlobals()
})

it.each([
  ['an iPhone', { width: 390, height: 844, hasTouch: true }, 'phone'],
  ['an iPhone on its side', { width: 900, height: 400, hasTouch: true }, 'phone'],
  ['a narrow window with a mouse', { width: 739, height: 900 }, 'phone'],
  ['an iPad in portrait', { width: 768, height: 1024, hasTouch: true }, 'tablet'],
  ['an iPad on its side', { width: 1180, height: 820, hasTouch: true }, 'tablet'],
  ['a window narrower than the desktop', { width: 999.5, height: 900 }, 'tablet'],
  ['a desktop', { width: 1440, height: 900 }, 'desktop'],
  ['a low window on a desktop', { width: 1200, height: 500 }, 'desktop']
])('%s is a %s', (_name, screen, device) => {
  stubScreen(screen)

  expect(renderHook(() => useDeviceClass()).result.current).toBe(device)
})

it('renders on a server, which has no screen to ask', () => {
  function Shell() {
    return <p>{useDeviceClass()}</p>
  }

  expect(renderToString(<Shell />)).toBe('<p>tablet</p>')
})

it('knows a component that arrives after the page has hydrated its screen at once, so nothing opens in the wrong shell', () => {
  stubScreen({ width: 390, height: 844, hasTouch: true })
  const seen: string[] = []

  renderHook(() => seen.push(useDeviceClass()))

  expect(new Set(seen)).toEqual(new Set(['phone']))
})
