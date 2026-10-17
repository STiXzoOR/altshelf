/**
 * When a source should next be fetched.
 *
 * Spec §2 measured about a quarter of feeds offline at any moment, so a run that retried every failure at full rate
 * would spend most of its cron budget on hosts that will not answer, at the expense of the ones that will. The
 * backoff doubles per consecutive failure and stops at a week — a ceiling rather than unbounded growth, because a
 * source that has been down for a month would otherwise next be tried some time next year and would never be seen
 * to recover.
 *
 * No jitter. With a few hundred sources on a daily cron there is no thundering herd to spread, and a deterministic
 * schedule is one a test can assert and a maintainer can predict.
 */

/**
 * Six hours: a floor rather than the cron interval.
 *
 * The scheduled run is daily, so this does not pace a healthy source — the tick does, and every healthy source is
 * overdue when it comes round. What it still buys is the ad-hoc run: `workflow_dispatch` can fire at any moment, and
 * without a floor a second run an hour after the first would ask three hundred publishers for a feed that cannot
 * have changed. The backoff below is the part that varies, and it is measured from here.
 */
export const BASE_INTERVAL_MINUTES = 360

/** One week. */
export const MAX_INTERVAL_MINUTES = 10_080

export function intervalMinutes(consecutiveFailures: number): number {
  const failures = Number.isFinite(consecutiveFailures) ? Math.max(0, Math.floor(consecutiveFailures)) : 0
  return Math.min(BASE_INTERVAL_MINUTES * 2 ** failures, MAX_INTERVAL_MINUTES)
}

export function nextFetchAt(now: Date, consecutiveFailures: number): Date {
  return new Date(now.getTime() + intervalMinutes(consecutiveFailures) * 60_000)
}
