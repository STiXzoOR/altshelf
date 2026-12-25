/** What the segmented control looks like, for the one that sets a value and the one whose choices are pages. */

/**
 * The scroller around the control on a phone, bled by what it would otherwise clip: the glass casts its shadow 10px down
 * with a blur of 30, and the control runs to the screen's edge as every strip does. From `md` every segment fits, so it
 * scrolls nothing and clips nothing.
 */
export const PAGE_TRAY = '-mx-6.25 -mt-5 -mb-10 px-6.25 pt-5 pb-10 md:m-0 md:overflow-visible md:p-0'

/** As wide as its segments where they are wider than the tray, so that the glass goes on under the last one. */
export const TRACK = 'h-10.5 w-max min-w-full rounded-full p-0.75 desktop:h-9'

/** A segment, with the height a finger needs beyond the one it is drawn at. */
export const SEGMENT =
  'relative h-full grow shrink-0 rounded-full px-4 text-callout font-medium after:absolute after:inset-x-0 after:-inset-y-1'
