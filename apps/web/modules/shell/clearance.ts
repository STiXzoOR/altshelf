/**
 * The room the floating bars and the device's own furniture leave the page, for both chromes.
 *
 * A phone's page starts under the clock, which is over the page since it covers the whole screen, and ends 112px above
 * the foot, so its last row scrolls clear of the bar, which has the same 4px step at most. An iPad's starts 24px under
 * the bar across its top: that bar's own offset, its 48px, and the air. The sides belong to `--gutter`, which has a notch in it.
 */
export const CONTENT_CLEARANCE =
  'flex-1 phone:pt-[env(safe-area-inset-top)] phone:pb-[calc(min(var(--spacing),4px)*28)] tablet:pt-[calc(max(var(--spacing)*5,env(safe-area-inset-top))+var(--spacing)*18)]'

/** The same room taken back, for what lies behind the clock and the bar: a product's header. */
export const UNDER_CLEARANCE =
  'phone:-mt-[env(safe-area-inset-top)] tablet:-mt-[calc(max(var(--spacing)*5,env(safe-area-inset-top))+var(--spacing)*18)]'
