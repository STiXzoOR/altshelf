# Storefront parity

Read this before changing anything the storefront renders, and before closing milestone 4. The contract is spec
section 15.

## The Astro site is the reference until it retires

Parity is proven, not asserted. Screenshots of both sites are taken at eight widths — 320, 360, 375, 430, 768, 1024,
1280 and 1920 — in both colour schemes, for home, the apps list, an app page, the versions sheet, the add sheet and the
settings sheet. Every screen must differ by under half a per cent of pixels.

### GOOD

```text
The pull request shows the diff for each screen, and names the three that differ:
"app page 375 dark: 0.31% — the Get pill is 1px taller because the new font stack rounds up. Accepted."
```

### BAD

```text
"Looks the same to me."
```

## Every remaining difference is explained, not averaged away

A screen under the threshold is not automatically fine. The threshold exists for antialiasing and subpixel text, not for
a component that moved four pixels. If a difference has a cause, name the cause in the pull request; if it does not, it
is a bug.

## A visual-regression baseline changes only with the change that caused it

Baselines live beside the end-to-end tests. Updating them in a separate commit, or in bulk, destroys the only signal
they carry.

### GOOD

```text
One commit: the component change and its updated baseline, with the diff visible in review.
```

### BAD

```text
"chore: update snapshots" — 40 files, no explanation.
```

## Parity is a gate, not a phase

The Astro site is not retired until parity passes. Until then it stays deployed and its feed URLs keep serving, so there
is never a window where the old thing is gone and the new thing is not ready.
