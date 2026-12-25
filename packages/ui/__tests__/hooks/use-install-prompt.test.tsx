import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

type Outcome = 'accepted' | 'dismissed'

/** The browser's own event, which it fires where the site can be installed. */
function offer(outcome: Outcome) {
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn<() => Promise<void>>(async () => {}),
    userChoice: Promise.resolve({ outcome })
  })
  act(() => {
    window.dispatchEvent(event)
  })
  return event
}

/** What the browser offered is kept outside React, so each test has a module of its own. */
async function load() {
  vi.resetModules()
  const hooks = await import('@altshelf/ui/hooks/use-install-prompt')
  hooks.listenForInstallPrompt()
  return hooks.useInstallPrompt
}

describe('useInstallPrompt', () => {
  let useInstallPrompt: Awaited<ReturnType<typeof load>>

  beforeEach(async () => {
    useInstallPrompt = await load()
  })

  it('has nothing to show until the browser says so', async () => {
    const hook = renderHook(() => useInstallPrompt())

    expect(hook.result.current.canInstall).toBe(false)
    expect(hook.result.current.isInstalled).toBe(false)
    expect(await hook.result.current.promptInstall()).toBe('unavailable')
  })

  it('knows of an offer from before it was mounted, and keeps the browser’s own banner away', () => {
    const event = offer('accepted')
    const hook = renderHook(() => useInstallPrompt())

    expect(hook.result.current.canInstall).toBe(true)
    expect(event.defaultPrevented).toBe(true)
  })

  it.each<Outcome>(['accepted', 'dismissed'])('shows the browser’s prompt once, and answers %s', async (outcome) => {
    const hook = renderHook(() => useInstallPrompt())
    const event = offer(outcome)
    expect(hook.result.current.canInstall).toBe(true)

    let answer: string | undefined
    await act(async () => {
      answer = await hook.result.current.promptInstall()
    })
    expect(answer).toBe(outcome)
    expect(event.prompt).toHaveBeenCalledOnce()
    // The browser takes each offer once.
    expect(hook.result.current.canInstall).toBe(false)
    expect(await hook.result.current.promptInstall()).toBe('unavailable')
  })

  it('has nothing to show once it is installed, from here or from the browser’s own menu', () => {
    const hook = renderHook(() => useInstallPrompt())
    offer('accepted')
    act(() => {
      window.dispatchEvent(new Event('appinstalled'))
    })

    expect(hook.result.current.canInstall).toBe(false)
    expect(hook.result.current.isInstalled).toBe(true)
  })
})
