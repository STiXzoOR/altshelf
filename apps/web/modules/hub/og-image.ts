/**
 * One renderer for every share card.
 *
 * A card is drawn when it is first asked for, and the edge keeps it until the next deployment (ADR 0048). A card whose icon did
 * not come is drawn without it and kept for a minute, so that the next crawler may find the icon there.
 */
import { withBriefCache, withCache } from '@/lib/cache-headers'
import { OG_SIZE } from '@/modules/hub/og-address'
import { LIST_ICONS, type OgCard, ogCard, type OgIcon, SOURCE_ICONS } from '@/modules/hub/og-card'
import { iconBytes, isAskable, type OgIconWidth } from '@/modules/hub/og-icons'
import { cardRenderer } from '@/modules/hub/og-renderer'

/** One transparent pixel. */
const NOTHING =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

/**
 * The graphemes on a card that neither font can draw. The renderer names them to whoever offers to draw them, and is
 * content with a blank here, because this layout is only measured.
 */
async function missingFrom(card: OgCard): Promise<ReadonlySet<string>> {
  const missing = new Set<string>()
  const renderer = await cardRenderer()
  await renderer.measure(ogCard(card), {
    ...OG_SIZE,
    loadFallbacks: (fallbacks) => {
      for (const fallback of fallbacks) {
        missing.add(fallback.grapheme)
      }
      return fallbacks.map((fallback) => ({ type: 'image', grapheme: fallback.grapheme, src: NOTHING }))
    }
  })
  return missing
}

async function withPicture(icon: OgIcon, width: OgIconWidth): Promise<OgIcon> {
  const picture = icon.url !== undefined && isAskable(icon.url) ? await iconBytes(icon.url, width) : null
  return picture === null ? icon : { ...icon, picture }
}

/**
 * The icons a shelf has room for, and no other is asked for unless one of those does not come. The ones after it then
 * take its place, once, because a crawler is waiting. A letter stands on the shelf only where there is no other icon.
 */
async function onShelf(icons: readonly OgIcon[], room: number): Promise<OgIcon[]> {
  const first = await Promise.all(icons.slice(0, room).map((icon) => withPicture(icon, 128)))
  const lost = first.filter((icon) => icon.picture === undefined)
  const next = await Promise.all(icons.slice(room, room + lost.length).map((icon) => withPicture(icon, 128)))
  const pictured = [...first, ...next].filter((icon) => icon.picture !== undefined)

  return [...pictured, ...lost].slice(0, room)
}

async function withPictures(card: OgCard): Promise<OgCard> {
  switch (card.shape) {
    case 'app':
      return { ...card, icon: await withPicture(card.icon, 384) }
    case 'source': {
      const [icon, icons] = await Promise.all([withPicture(card.icon, 384), onShelf(card.icons, SOURCE_ICONS)])
      return { ...card, icon, icons }
    }
    case 'list':
      return { ...card, icons: await onShelf(card.icons, LIST_ICONS) }
    case 'page':
      return card
  }
}

const iconsOf = (card: OgCard): readonly OgIcon[] => [
  ...('icon' in card ? [card.icon] : []),
  ...('icons' in card ? card.icons : [])
]

export async function renderOgCard(card: OgCard): Promise<Response> {
  const [pictured, missing] = await Promise.all([withPictures(card), missingFrom(card)])
  const renderer = await cardRenderer()
  const png = await renderer.render(ogCard(pictured, missing), { ...OG_SIZE, format: 'png' })
  const response = new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png' } })
  const isWhole = iconsOf(pictured).every((icon) => icon.picture !== undefined || !isAskable(icon.url))

  return isWhole ? withCache(response) : withBriefCache(response)
}
