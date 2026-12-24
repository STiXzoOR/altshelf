import { fireEvent, waitFor } from '@testing-library/react'
import { expect, vi } from 'vitest'
import type { StoreFilter } from '../../hooks/use-store.ts'
import { openLink } from '../../lib/open-link.ts'

/** Chooses the reader's store, as the switcher's cookie does. */
export function chooseStore(store: StoreFilter): void {
  document.cookie = `altshelf-store=${store}; path=/`
}

/**
 * Presses every Get and Add in a part of the page, and answers with the links they followed into the store.
 *
 * For a page that knows its app and a store that is chosen, on a phone: nothing is then asked for, and nothing opens. The
 * file has `vi.mock('@/lib/open-link', …)`, because jsdom has nowhere to go.
 */
export async function linksOf(within: Element): Promise<(string | undefined)[]> {
  vi.mocked(openLink).mockClear()
  for (const get of within.querySelectorAll('[data-slot="get-button"]')) {
    const before = vi.mocked(openLink).mock.calls.length
    fireEvent.click(get)
    // The first press brings what works the link out.
    await waitFor(() => expect(openLink).toHaveBeenCalledTimes(before + 1))
  }
  return vi.mocked(openLink).mock.calls.map((call) => call[0])
}
