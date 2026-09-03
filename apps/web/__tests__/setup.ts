/**
 * What jsdom does not implement and a component legitimately depends on.
 *
 * `ResizeObserver` is the only entry so far. jsdom ships none, and a component that measures its own box — the
 * prose clamp, which must know whether the text actually overflows before offering a "more" control — throws on
 * mount without it. The stub observes nothing; tests that care about a measurement set the geometry themselves.
 */
class NoopResizeObserver implements ResizeObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

globalThis.ResizeObserver ??= NoopResizeObserver
