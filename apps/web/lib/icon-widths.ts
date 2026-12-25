/**
 * Which widths the optimiser is asked for, for the picture in an icon's box.
 *
 * A small icon asks for two and not for `sizes`, with which `next/image` lists every width there is: about 2 KB of markup
 * for each icon, and Apps has a hundred. It names 96 for each of them, because Next adds twice that and no more: 256 is
 * what an iPhone took from the whole list for a box of 48, 56 or 64, so its icons are as sharp as they were. A chart's box
 * is 45 there and 82 at most. A header's icon is one on its page, and has a size for each device.
 */
export const iconWidths = (isHero: boolean) =>
  isHero ? { fill: true, sizes: '(min-width: 1000px) 194px, 128px' } : { width: 96, height: 96 }
