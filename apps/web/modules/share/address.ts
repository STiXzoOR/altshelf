/** The address in what another app shared, and the page of AltShelf's it leads to. */
import { normalizeSourceId } from '@altshelf/core/source-id'
import type { Shared } from '@/lib/shared'

/** Punctuation that ends the sentence an address is in, and not the address. */
const TRAILING = /[.,;:!?)\]}>'"’”]+$/

/** No address of a feed is longer, and looking through a longer word for its end can hold the page up for seconds. */
const LONGEST = 2048

function httpsAddress(text: string): URL | undefined {
  const url = URL.canParse(text) ? new URL(text) : undefined

  return url?.protocol === 'https:' ? url : undefined
}

function addressIn(text: string): URL | undefined {
  for (const word of text.split(/\s+/).filter((each) => each.length <= LONGEST)) {
    // A link that adds a source to an installer has the feed's address inside it.
    const inside = /^[a-z][a-z0-9+.-]*:\/\/\S*?[?&]url=(\S+)$/i.exec(word)?.[1]
    const isInstaller = inside !== undefined && !/^https?:/i.test(word)
    const found = httpsAddress(
      isInstaller
        ? (new URLSearchParams(`url=${inside}`).get('url') ?? '')
        : (/https:\/\/\S+/i.exec(word)?.[0] ?? '').replace(TRAILING, '')
    )
    if (found !== undefined) {
      return found
    }
  }

  return undefined
}

/** Android gives a shared page's address as text, so all three fields are read. */
export function sharedAddress(shared: Shared): URL | undefined {
  for (const text of [shared.url, shared.text, shared.title]) {
    const found = text === undefined ? undefined : addressIn(text)
    if (found !== undefined) {
      return found
    }
  }

  return undefined
}

/** The page of the source whose feed is at an address, out of every source's slug by its identity. */
export function sharedSource(address: URL, sources: Readonly<Record<string, string>>): string | undefined {
  const id = normalizeSourceId(address.href)

  return Object.hasOwn(sources, id) ? `/sources/${sources[id]}` : undefined
}
