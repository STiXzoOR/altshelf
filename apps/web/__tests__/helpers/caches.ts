import { vi } from 'vitest'

/** The browser's caches, as far as one small answer needs them. jsdom has none. */
export function stubCaches(): void {
  const stores = new Map<string, Map<string, Response>>()
  const open = async (name: string) => {
    const store = stores.get(name) ?? new Map<string, Response>()
    stores.set(name, store)

    return {
      put: async (key: string, answer: Response) => void store.set(key, answer),
      match: async (key: string) => store.get(key)?.clone(),
      delete: async (key: string) => store.delete(key)
    }
  }
  vi.stubGlobal('caches', { open })
}
