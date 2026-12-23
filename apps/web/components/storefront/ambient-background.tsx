import Image from 'next/image'
import { isOptimisableImage } from '@/lib/image-hosts'

/**
 * `apps.apple.com`'s ambient background — the wash behind the top of its Apps and grouping pages — read from the DOM
 * and stylesheet on 2026-09-06. It is not a glow on the carousel: it is one layer per hero card in an absolute box
 * the column's width and the page's height, `overflow: hidden`, against the page's top and under everything, so it
 * sits behind the title as well and runs past the column's edges. Each layer is the card's artwork at a thumbnail's
 * size under the veil and the page ground, blurred 20 and saturated 1.3 at 16:9 of the column scaled 1.2 (1416 × 797
 * from (142, −66) at 1440), at opacity 0 until the strip is on its card; inside it the overlay — the same artwork at
 * 250 % from the far corner, brightened and desaturated, blended `overlay` at .3. Paging the strip crossfades them.
 *
 * Apple paints the artwork as `background-image`; here it is `next/image`, which is the same picture through the
 * optimiser at a thumbnail's width with the rules — `ambient-layer`, `ambient-art`, `ambient-veil`,
 * `ambient-overlay` in `globals.css` — expressing Apple's `background-size` and `background-position` as transforms.
 *
 * The box needs a positioned ancestor to measure against: the chrome's root is `relative isolate` and nothing between is
 * positioned, so this lands at the screen's top wherever in the page the carousel sits, runs under the sidebar and the
 * bars, and its negative z-index stays under all of them.
 */
interface AmbientBackgroundProps {
  /** One picture per card, in the strip's order — or nothing for a card whose artwork must not be painted. */
  artworks: readonly (string | undefined)[]
  /** The card the strip is on. */
  current: number
}

/**
 * Apple's thumbnail is 400 × 239; a portrait screenshot at 128 wide holds as many pixels as a wash blurred by 20 needs,
 * and paints too few bits per pixel to count as the page's largest paint, which the 256 it was did.
 */
const SIZES = '128px'

/** How many layers either side of the current one carry their picture: the next page's is ready before it is asked for. */
const AROUND = 1

export function AmbientBackground(props: AmbientBackgroundProps) {
  return (
    <div
      data-slot='ambient'
      aria-hidden='true'
      className='pointer-events-none absolute inset-x-0 top-0 -z-10 h-full overflow-hidden'
    >
      {props.artworks.map((art0, index) => {
        // Twelve pictures loaded at once for a wash a reader sees one of; Apple fetches all of its thumbnails, but
        // the Apps page's image budget on a real catalogue said not to.
        const art = Math.abs(index - props.current) <= AROUND ? art0 : undefined
        return (
          <div
            // Layers are positional: the strip's cards never reorder, and two cards may share a picture.
            // eslint-disable-next-line react/no-array-index-key -- see above
            key={index}
            data-slot='ambient-layer'
            data-active={index === props.current ? '' : undefined}
            className='ambient-layer'
          >
            {art === undefined ? null : (
              <Image
                data-slot='ambient-art'
                src={art}
                alt=''
                fill
                sizes={SIZES}
                // The first layer is the page's largest paint above the fold, so it loads eagerly.
                priority={index === 0}
                unoptimized={!isOptimisableImage(art)}
                className='ambient-art'
              />
            )}
            <div data-slot='ambient-veil' className='ambient-veil' />
            <div data-slot='ambient-overlay' className='ambient-overlay'>
              {art === undefined ? null : (
                <Image
                  data-slot='ambient-overlay-art'
                  src={art}
                  alt=''
                  fill
                  sizes={SIZES}
                  priority={index === 0}
                  unoptimized={!isOptimisableImage(art)}
                  className='origin-bottom-right scale-250 object-cover'
                />
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
