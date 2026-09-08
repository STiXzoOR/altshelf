import type { Screenshot } from '@altshelf/constants/catalog'

/** How many a search card shows: `apps.apple.com`'s three, in thirds. */
const CARD_SHOTS = 3

/**
 * The screenshots a search card shows (spec §20.6): the phone's, else the tablet's, three at most.
 *
 * One choice made once, on the server that publishes the listing and in the card that draws it, so the endpoint
 * never sends a card a picture it would not show. A publisher that tagged nothing sent phone pictures.
 */
export function cardScreenshots(screenshots: readonly Screenshot[] | undefined): readonly Screenshot[] {
  const all = screenshots ?? []
  const phone = all.filter((shot) => shot.device !== 'ipad')

  return (phone.length > 0 ? phone : all).slice(0, CARD_SHOTS)
}
