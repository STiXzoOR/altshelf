import { hub } from '@/data/hub'
import type { StoreFilter } from '@/modules/shell/preferences'

/**
 * Searches worth trying, best first. They are what a reader types and not prose, so they are the same in every language.
 *
 * Each was looked up in the real catalogue. The words are matched whole there, so "emulator" finds thirty apps where
 * "emulators" finds three.
 */
const WORDS = ['emulator', 'manga', 'virtual machines', 'shortcuts', 'music', 'video', 'notes', 'clipboard'] as const

const SHOWN = 4

/** The first of them that find something the reader's store can install. A store with few apps has fewer. */
export async function discoverOf(store: StoreFilter): Promise<readonly string[]> {
  const found = await Promise.all(
    WORDS.map((q) => hub().search({ q, limit: 1, ...(store === 'all' ? {} : { store }) }))
  )

  return WORDS.filter((_word, index) => (found[index]?.total ?? 0) > 0 && found[index]?.isLoose !== true).slice(
    0,
    SHOWN
  )
}
