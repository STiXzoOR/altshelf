import { render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PREFERENCE_SCRIPT_ID, PreferenceScript } from '@/modules/shell/preference-script'

/**
 * The script that decides what the first paint looks like.
 *
 * It runs before React, before hydration and before anything is on screen, which is the only moment sensitive
 * artwork can be blurred without being visible first. Everything asserted here is a way that fails silently: a
 * throw stops the whole script and takes the blur with it, and a stored value nobody validated becomes an
 * attribute selector that matches nothing.
 */
function source(): string {
  const view = render(<PreferenceScript />)
  const script = view.container.querySelector('script')
  return script?.textContent ?? ''
}

/** Runs the real script against this document, which is what the browser does with it. */
const boot = (): void => {
  new Function(source())()
}

afterEach(() => {
  localStorage.clear()
  document.documentElement.removeAttribute('data-store')
  document.documentElement.removeAttribute('data-nsfw')
  document.documentElement.removeAttribute('data-dismissed')
  vi.restoreAllMocks()
})

describe('the preference script', () => {
  it('is one script with an id, so a second copy is a visible mistake', () => {
    const scripts = render(<PreferenceScript />).container.querySelectorAll('script')

    expect(scripts).toHaveLength(1)
    expect(scripts[0]?.id).toBe(PREFERENCE_SCRIPT_ID)
  })

  it('stays under the twenty lines §7.3 allows it', () => {
    // The budget is the point: this runs before paint on every page, and anything long enough to need review is
    // long enough to belong in a module that does not.
    expect(source().trim().split('\n').length).toBeLessThanOrEqual(20)
  })

  it('reaches for nothing it would have to wait for', () => {
    expect(source()).not.toMatch(/document\.write|import |require\(|fetch\(/)
  })

  it('applies the default when nothing is stored', () => {
    boot()

    // Blur by default, because the reader who has expressed no preference is the one who must not be shown it.
    expect(document.documentElement.dataset['nsfw']).toBe('blur')
  })

  it('says which notices have been dismissed, and nothing where it cannot tell', () => {
    localStorage.setItem('notices', JSON.stringify(['unverified', 'nsfw']))
    boot()
    expect(document.documentElement.dataset['dismissed']).toBe('unverified nsfw')

    delete document.documentElement.dataset['dismissed']
    localStorage.setItem('notices', 'not json at all')
    boot()
    expect(document.documentElement.dataset['dismissed']).toBeUndefined()
    // What comes after it is still applied.
    expect(document.documentElement.dataset['nsfw']).toBe('blur')
  })

  it('applies what the reader chose', () => {
    localStorage.setItem('nsfw', JSON.stringify('show'))

    boot()

    expect(document.documentElement.dataset['nsfw']).toBe('show')
  })

  it('leaves the store alone, because the store is a cookie the server reads (ADR 0043)', () => {
    localStorage.setItem('store', JSON.stringify('pal'))

    boot()

    expect(source()).not.toMatch(/dataset\.store|'store'/)
    expect(document.documentElement.dataset['store']).toBeUndefined()
  })

  it('falls back rather than trusting a value it does not recognise', () => {
    // localStorage is the reader's to edit, and an unrecognised value would become a selector matching nothing —
    // which looks like every piece of artwork shown plainly.
    localStorage.setItem('nsfw', JSON.stringify('maybe'))

    boot()

    expect(document.documentElement.dataset['nsfw']).toBe('blur')
  })

  it('falls back rather than throwing on a value that is not JSON at all', () => {
    localStorage.setItem('nsfw', '{')

    expect(boot).not.toThrow()
    expect(document.documentElement.dataset['nsfw']).toBe('blur')
  })

  it('still paints for a browser with site data blocked', () => {
    // Safari in Lockdown Mode and a Chrome profile with third-party data blocked both throw on the getter itself,
    // rather than returning null. An unguarded read there takes the whole first paint down.
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError')
    })

    expect(boot).not.toThrow()
    expect(document.documentElement.dataset['nsfw']).toBe('blur')
  })
})
