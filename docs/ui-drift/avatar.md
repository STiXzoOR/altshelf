# avatar

**Not used** for `app-icon`, which is built from a plain `img` over a tile instead. The component stays installed for
the places it fits — a source's round mark, a developer's face — and is unmodified.

**Why:** `Avatar.Image` mounts no element until the artwork has loaded. It preloads through a detached
`new window.Image()` and only then renders the `img`. Two consequences follow, and both are load-bearing on a storefront
rather than on a profile row:

- **`loading='lazy'` never applies.** The attribute is set on an element the browser is not laying out yet, so it does
  not defer anything. A source page lists every app a source carries — a hundred rows is ordinary — and the preloads all
  start the moment the list mounts. §7.5 exists to prevent exactly that.
- **The fallback is a state rather than a layer.** Nothing is painted where the artwork will go until it arrives, so a
  slow icon leaves a hole that fills in, rather than a tile that is replaced.

`app-icon` uses `next/image` over a tile: the initial sits underneath and the artwork is painted over it, so there is no
state to be in. Artwork that fails to load leaves an empty image — `alt` is empty, so browsers draw nothing for it — and
the tile shows through. The framework owns the lazy loading, the `sizes` hint and the blur placeholder, which is the
second reason not to use `avatar`: a primitive in `packages/ui` cannot import Next at all (ADR 0037).

**Revert when:** Base UI renders the `img` element itself and lets the browser own the load. Then the primitive is doing
what the platform does and there is no reason to hand-roll one.
