import type { AppView } from '@altshelf/constants/catalog'

/**
 * The picture a card's wash and the page's wash are painted from: the app's icon, and its first screenshot when it has
 * none. An icon is drawn in the app's own colours; a screenshot has every colour in it, and blurs to a grey.
 *
 * Nothing for a mature app: no reader could blur a wash.
 */
export function washArt(app: AppView): string | undefined {
  if (app.sensitive === true) {
    return undefined
  }

  return app.iconUrl === '' ? app.screenshots?.[0]?.url : app.iconUrl
}
