# toast

**Diverges:** the parts are UI SDK's `Toast`, not Base UI's, and the look is a capsule of thick glass at the top of the
screen.

**Why:** ADR 0049. The registry's `toast` is built on `@base-ui/react/toast`, which would be a second primitive library
beside UI SDK for this one component. UI SDK's does what the registry's does (a queue that is called from anywhere, a
swipe, timers that wait for a pointer or a hidden page, one announcement) and puts it in the browser's top layer, so it
is over a modal sheet and can be pressed there. The names are the registry's: `toast`, `ToastProvider`, and a slot for
each part.

- `toast()` is UI SDK's own: `toast('Link copied', { id, duration, action, description })` returns an id, and
  `toast.dismiss(id)` takes it back. There is no manager object to pass around.
- `ToastProvider` is only the region. It takes `label` and `closeLabel`, because the package knows no language, and
  wraps nothing.
- The surface slides and never fades. `ToastContent` inside it fades, because glass under an opacity frosts nothing.
- A toast that goes by itself has no Close. One with an action, or with `duration: Infinity`, has.
- It stands under the clock, on an iPad under the bar across the top, and under a phone's product bar while that shows.

**Revert when:** the registry ships a UI SDK style of its own.
