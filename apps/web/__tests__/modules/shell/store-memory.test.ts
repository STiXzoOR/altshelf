import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  onStoreChosenElsewhere,
  readStore,
  rememberStore,
  settleStore,
  subscribeToStore
} from '@/modules/shell/store-memory'

const KEY = 'altshelf-store'

const cookie = (value: string) => {
  document.cookie = `${KEY}=${value}; path=/`
}

/** Every cookie a script writes from here on, as it was written. */
const written = (): string[] => {
  const writes: string[] = []
  const set = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')?.set
  vi.spyOn(document, 'cookie', 'set').mockImplementation((value) => {
    writes.push(value)
    set?.call(document, value)
  })
  return writes
}

afterEach(() => {
  vi.restoreAllMocks()
  document.cookie = `${KEY}=; path=/; max-age=0`
  localStorage.clear()
})

describe('the store a visit begins with', () => {
  it('is written again with its full age, so a reader who comes back within the week keeps it', () => {
    cookie('pal')
    localStorage.setItem(KEY, 'pal')
    const writes = written()

    expect(settleStore()).toBe('same')
    expect(writes).toEqual([`${KEY}=pal; path=/; max-age=31536000; samesite=lax`])
  })

  it('is another than the kept pages are of when the cookie and the record differ, and the record follows', () => {
    cookie('classic')
    localStorage.setItem(KEY, 'pal')

    expect(settleStore()).toBe('changed')
    expect(localStorage.getItem(KEY)).toBe('classic')
    expect(settleStore()).toBe('same')
  })

  it('is taken for a change when there is no record, because pages may have been kept for every store', () => {
    cookie('pal')

    expect(settleStore()).toBe('changed')
    expect(localStorage.getItem(KEY)).toBe('pal')
  })

  it('comes back from the record when its cookie is gone', () => {
    localStorage.setItem(KEY, 'pal')
    const writes = written()

    expect(settleStore()).toBe('restored')
    expect(writes).toEqual([`${KEY}=pal; path=/; max-age=31536000; samesite=lax`])
    expect(localStorage.getItem(KEY)).toBe('pal')
  })

  it('is every store when the browser refuses the cookie, once and for all', () => {
    localStorage.setItem(KEY, 'pal')
    vi.spyOn(document, 'cookie', 'set').mockImplementation(() => {})

    expect(settleStore()).toBe('changed')
    expect(localStorage.getItem(KEY)).toBeNull()
    expect(settleStore()).toBe('same')
  })

  it.each([null, 'all', 'nonsense'])('is every store for a reader who never chose one: %s', (record) => {
    if (record !== null) {
      localStorage.setItem(KEY, record)
    }
    const writes = written()

    expect(settleStore()).toBe('same')
    expect(writes).toEqual([])
  })

  it('throws nothing when the browser refuses the storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('refused', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('refused', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('refused', 'SecurityError')
    })

    expect(settleStore()).toBe('same')
    cookie('pal')
    expect(settleStore()).toBe('changed')
    expect(() => rememberStore('pal')).not.toThrow()
  })
})

it('a store that is chosen is in the cookie and in the record', () => {
  rememberStore('feather')

  expect(document.cookie).toContain(`${KEY}=feather`)
  expect(localStorage.getItem(KEY)).toBe('feather')
})

/** WebKit tells a tab of the record some milliseconds before that tab can read the cookie, and tells it nothing after. */
describe('a store that is chosen in another tab', () => {
  const hear = (newValue: string | null) => window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue }))
  let stop: () => void
  beforeEach(() => {
    stop = onStoreChosenElsewhere(() => {})
  })
  afterEach(() => {
    rememberStore('all')
    stop()
  })

  it('is the store at once, though the cookie still names the one before', () => {
    cookie('pal')
    const seen: string[] = []
    const leave = subscribeToStore(() => seen.push(readStore()))
    hear('sidestore')
    leave()

    expect(seen).toEqual(['sidestore'])
  })

  it('gives way to the cookie once that has come', () => {
    cookie('pal')
    hear('sidestore')
    cookie('sidestore')
    expect(readStore()).toBe('sidestore')

    cookie('classic')
    expect(readStore()).toBe('classic')
  })

  it('gives way to one that is chosen here, and to a record that is taken away', () => {
    cookie('pal')
    hear('sidestore')
    rememberStore('feather')
    expect(readStore()).toBe('feather')

    hear('sidestore')
    hear(null)
    expect(readStore()).toBe('feather')
  })
})
