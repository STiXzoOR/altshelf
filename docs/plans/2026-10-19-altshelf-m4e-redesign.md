# AltShelf Milestone 4e — the redesign: the App Store on every screen, in Luma and Liquid Glass

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> `pnpm plan:status` rewrites `docs/plans/PROGRESS.md` from those checkboxes; run it after every task.

**Status:** in progress

**Goal:** AltShelf looks and behaves like `apps.apple.com` on a desktop and like the App Store app on an iPhone and an
iPad, in shadcn Luma with a Liquid Glass control layer and the cabinet brand. It shows five stores (adding Feather and
LiveContainer) and a category and labels for every app, builds Today from what the feeds publish, and installs as a PWA.

**Architecture:** Nothing moves between packages. `packages/ui` gains the materials, the device-class variants, the
brand module and four primitives (responsive popover, autocomplete, toast, alert). The storefront components in
`apps/web/components/storefront/` are merged, restyled or replaced (ADR 0037). The chrome is chosen by CSS alone from
three `@custom-variant`s, so every page stays a static, prerendered shell (ADR 0044). Two facts are decided at index
time, so pages only read them: a catalogue app's category (the registry override, the feed, another source, the App
Store genre, keywords), and the feed's own `nsfw`. Get becomes one flow component per page that any lockup can open.

**Tech Stack:** what is here — Next 16 with Cache Components, React 19, Tailwind 4, shadcn Luma on UI SDK (ADR 0049),
Hugeicons, `next-intl`, `node:sqlite` snapshot through Drizzle, vitest with Testing Library, axe and MSW, Storybook 10,
Playwright (Chromium and WebKit), Takumi. New: `opentype.js` (a dev dependency, for the wordmark script), `uqr` (through
`@hirael/qr-code`), `@serwist/turbopack`.

**Spec:** `docs/specs/2026-10-19-redesign-design.md` is the contract; it amends
`docs/specs/2026-09-02-altshelf-design.md` where its §9 says. Mockups: the Claude Design canvas linked from the spec;
board names (`PhoneApp`, `DeskGet`, …) are cited per task. Where the canvas and the spec disagree, the spec wins.

## Phases

| Phase | Delivers                                                                                                             | Branch              |
| ----- | -------------------------------------------------------------------------------------------------------------------- | ------------------- |
| A     | The record: ADRs 0045–0047, the spec amendments, this plan                                                           | `feat/m4e-redesign` |
| A2    | UI SDK: the primitives move from Base UI, and Base UI leaves the tree                                                | same                |
| B     | The design system: device classes, materials, the sheet radius, the dark ground and type per chrome                  | same                |
| C     | The brand: the cabinet mark, the wordmark, the icons, the manifest and Open Graph mark                               | same                |
| D     | Five stores, and every page from the edge: the store in the path, edge caching, prefetch on intent, prebuilt deploys | same                |
| E     | A category and labels for every app: overrides, the App Store genre, the feed's `nsfw`, flag suggestions             | same                |
| F     | The chrome: tab bars, the floating glass sidebar with the store switcher, settings, the store picker                 | same                |
| G     | The furniture: one lockup, one editorial card, glass controls, ambient colour, overlays, autocomplete                | same                |
| H     | Get, from anywhere: one flow per page, opening, the desktop QR, not for your store                                   | same                |
| I     | The pages: Today from the feeds, Apps and Games, categories, sources, the app page, search, the new pages            | same                |
| J     | The PWA: install, the service worker, the offline state                                                              | same                |
| K     | The review loop and the gate                                                                                         | same                |

Each phase ends with a gate and leaves the site working, so a phase can ship on its own.

---

## Decisions this plan takes

The spec decides the product. These are the plan's own calls, so the executor does not re-decide them.

1. **One milestone document, 4e.** Milestone 4's row in §16 gains a fifth document. Milestone 7's brand deliverables
   (icon, wordmark, touch icon, Open Graph mark) move here; milestone 7 keeps the STiX content move.
2. **Device classes are three Tailwind custom variants**, `phone:`, `tablet:` and `desktop:`, declared once in
   `globals.css` with the spec's media conditions. No component reads the user agent, and no width-only breakpoint
   decides chrome.
3. **Materials are utilities, not tokens.** `material-glass`, `material-clear` and `material-tinted` replace the
   `backdrop-material*` family, so ADR 0036's vocabulary rule holds without amendment.
4. **The brand is computed, not drawn.** The mark is generated from the spec's numbers by
   `packages/ui/src/brand/mark.ts`. The wordmark's outlines come from a script over the vendored font. Every raster is
   rendered by Takumi from the same source, and drift tests keep the committed files equal to a fresh build.
5. **Get for Feather and LiveContainer installs; the rest add the source.** The deep-link table in the spec's §7.2 is
   implemented as written, and `altstore://` is retired in favour of `altstore-classic://`.
6. **Categories are decided in `recompute-catalog`.** The App Store lookup is an indexer fetch, cached in the snapshot.
   Pages read `catalog.category` as they do today.
7. **Each material keeps its light and dark values inside its own utility**, as local custom properties with a
   `&:is(.dark *)` override, the way `ambient-veil` already works, so nothing is added to `:root`. The two recipe
   utilities that are not glass are renamed `protection-card` and `product-wash`. A fourth glass utility,
   `material-thumb`, is the segmented control's thumb.
8. **iOS type is the base; the desktop overrides it.** The role utilities take iOS values and §20.4's under `desktop:`.
   The black dark ground is one media block under the negation of the desktop query.
9. **The brand renders from one SVG source.**
   - `brandIconSvg()` returns the icon as a string. Takumi rasterises it in `apps/web/scripts/brand-assets.ts`, so
     `packages/ui` gains no native dependency, and `favicon.ico` holds a 48 and a 32 px drawing.
   - The runtime mark is cubic Béziers through 64 samples per contour; the 1024 px raster uses 256.
   - `--font-wordmark` and the storefront `Wordmark` go. STiX's own lockup belongs to single-source mode, milestone 8.
10. **One builder for the store's rows.** `storeOptions(words)` in `apps/web/modules/shell/store-options.ts` (Task 15)
    feeds the switcher, the picker, settings and the Get sheet. `STORE_IDS` becomes a `const` tuple. Carriers carry
    `downloadUrl` as data, never rendered. Milestone 4d's open Task 16 is taken over by Tasks 16b and 16c.
11. **Facts decided once, at index time.**
    - The App Store facts live in `@altshelf/db` (`app_store_facts`), and registry overrides reach the snapshot as a
      `category_overrides` table.
    - Labels are computed per catalogue row (`catalog.labels`).
    - The parser keeps the source's `nsfw` and the app's `patreon` object.
    - Flag suggestions get their own issue, "Flags to review", because the health issue closes when nothing fails.
12. **Storefront components read `Listing`.** `Lockup` takes `listing`. It keeps today's non-interactive `pill` until
    Phase H's `GetButton` fills its `action` slot.
13. **Device classes in JavaScript** are `PHONE_QUERY`, `TABLET_QUERY` and `DESKTOP_QUERY` in
    `packages/ui/src/lib/device-class.ts`, kept equal to the CSS variants by a drift test. `ResponsiveDialog` and
    `ResponsivePopover` switch on the phone query.
14. **The chrome root is the one isolated group.** `main` loses `isolate`, so the wash, the sidebar and the page are one
    compositing group and every glass element frosts the wash.
15. **A category appears once it has six apps** (`CATEGORY_MINIMUM_APPS`). A new `app/[locale]/(hub)/layout.tsx`
    provides which categories are visible.
16. **Today keeps time through `apps/web/lib/clock.ts`.** `now(lastIndexedAt)` answers the snapshot's index time, and
    honours `ALTSHELF_NOW` outside production. The feature card rotates daily among the eligible items (`pickDaily`), at
    most one per source per seven days. The numbers ribbon, the category tiles and the per-category shelves leave Today.
17. **Get is one provider in `app/[locale]/layout.tsx`.** `InstallActions` and `ActionSheet` are deleted. The desktop QR
    code is drawn at `/api/qr?path=`.
18. **Every page comes from the edge, and is rendered about once per day** (redesign spec §7.10, ADR 0048). The store
    moves from the cookie into the path, and the proxy (or a config rewrite) maps it there unseen. A page is cached at
    the edge until the next daily deployment, and so is the API the Get flow reads. Links prefetch on intent, not on
    sight. Production builds run in GitHub Actions and reach Vercel prebuilt. Measured before deciding (2026-10-19):
    - every page answered `private, no-store` and missed the cache, rendered in `iad1` for a visitor entering at `fra1`,
      0.4–0.6 s to the first byte against 0.22 s for an edge hit;
    - one Today visit made 72 renders, the document plus 71 prefetches;
    - from 17 September to 18 October, rendering cost $8.05 (56 % of usage) and builds $4.69 (33 %), before launch.
19. **The worker caches by kind.**
    - Pages are network-first with an `/offline` fallback.
    - Images and static assets are stale-while-revalidate (Serwist's `defaultCache`).
    - The worker is `/serwist/sw.js`, with scope `/`.
    - Screenshot baselines are Chromium on Linux, through an `update-screenshots` input on `e2e.yml`.
    - The JavaScript budget is all but spent (549 of 550 KB), so code a tap needs loads on tap. Raising the number is
      the maintainer's dated decision.

## Amended on 2026-12-23

A working prototype of the redesign was approved, with UI SDK as the primitive library. These rulings bind every task. A
task below that says otherwise is out of date: follow this section.

20. **UI SDK, not Base UI.** Where a task names a Base UI part, use its UI SDK counterpart: `sheet` and `drawer` →
    `drawer` (`side`); `popover` as a phone sheet → `popover` with `presentation='sheet'`; `dropdown-menu` → `menu`;
    `autocomplete`, `toast`, `toggle`, `radio`, `switch` and `tabs` → the parts of the same name; the segmented control
    → `segmented-control`. `ResponsivePopover` and `ResponsiveDialog` are thin wrappers that set `presentation` from the
    phone query, not two trees. Only `packages/ui` imports UI SDK. A test that pinned a Base UI attribute pins the UI
    SDK one. **2026-12-23:** `sheet` stays on `dialog` for Task 1c, where the look may not change. Its menu bar goes in
    Task 26, and Task 27 builds the floating sidebar panel, on `drawer` with `side` if the panel is to follow a finger.
21. **The approved material values** replace Task 3's where they differ:
    - `material-glass`, light fill `linear-gradient(180deg, oklch(1 0 0 / 0.8), oklch(1 0 0 / 0.6))`; dark
      `linear-gradient(180deg, oklch(0.34 0 0 / 0.72), oklch(0.22 0 0 / 0.66))`; `blur(22px) saturate(180%)` in both.
    - A new `material-glass-thick`, the same edge, rim, shadow and blur over light
      `linear-gradient(180deg, oklch(0.985 0.002 286 / 0.9), oklch(0.965 0.003 286 / 0.86))` and dark
      `linear-gradient(180deg, oklch(0.27 0 0 / 0.86), oklch(0.21 0 0 / 0.86))`. Sheets, dialogs, popovers, menus, the
      autocomplete panel, toasts and the product bar use it. Bars, the sidebar, round buttons, chips, search fields and
      segmented tracks use `material-glass`.
    - `material-clear`, fill `linear-gradient(180deg, oklch(1 0 0 / 0.28), oklch(1 0 0 / 0.12))` in both schemes.
    - `material-tinted`, light `linear-gradient(180deg, oklch(0.55 0.09 196), oklch(0.46 0.088 200))`; dark
      `linear-gradient(180deg, oklch(0.8 0.08 172), oklch(0.7 0.08 175))`.
    - Under `prefers-contrast: more` glass is solid with `border: 1px solid currentColor`.
22. **Labels are the recommended copy's.** Task 22 computes `catalog.labels` from the canonical source's flags, its own
    `nsfw`, and the app's kinds, beta state and `patreon`, never from the union of carriers. Each carrier has its own
    `labels`, which "Available from" shows.
23. **Emulators.** Task 20 also decides `catalog.emulator`, a boolean: a registry override first, then a keyword rule on
    a game's name, subtitle and first sentence. Task 47 gives Games an Emulators shelf, whose See All is a list of its
    own.
24. **Edge to edge.** `globals.css` holds `--gutter` (20 px; 28 from 740; 40 from 900), `--dock` (the sidebar's room,
    260 on a desktop, else 0), `--measure` (1260; 1340 on a desktop) and `--spare`,
    `max(0px, (100vw - var(--dock) - var(--measure)) / 2)`. Two utilities use them: `bleed`, for a shelf that scrolls to
    the screen's edge and rests in line with the content, and `flood`, for colour that reaches both edges under content
    that keeps its measure. Tests measure a header and a shelf at 390, 820, 1376 (touch), 1440, 1674, 1920 and 2560.
25. **The product bar.** On a phone, an app or source page has a floating `material-glass-thick` bar with the back
    button, the icon, the name and Get. It fades in by a scroll-driven animation once the header has gone (Task 61a),
    and is there without one where the browser has none. Task 34 builds it.
26. **The desktop Get** also offers "Download the app file" ("For AltServer or Sideloadly", with the size) when the
    recommended copy has an https archive, and "Copy link". A PAL app has no file to offer.
27. **Motion** (withdrawn by amendment 42). A pushed page glides in from 28 px over 380 ms on
    `cubic-bezier(0.32, 0.72, 0, 1)`, and comes from the other side on the way back. It never fades, because fading a
    parent switches its glass off. The animation fills backwards only: a finished `translate` would still contain the
    page's fixed bars. Reduced motion shows the page at once.
28. **A floating sheet** is lifted 8 px with `transform`; UI SDK drives `translate` and leaves a bottom margin out of
    the sheet's resting place.
29. **Icons**, all Hugeicons: Today `News01Icon`, Apps `Layers01Icon`, Games `GameController03Icon`, Sources
    `InternetAntenna02Icon`, Search `Search01Icon`, Settings `Settings01Icon`, copy a link `Link04Icon`, Official
    `ShieldCheckIcon`, the sidebar toggle `SidebarLeftIcon`, offline `WifiOff01Icon`.
30. **Touch targets** are 44 px, by an invisible `::after` where the control is drawn smaller. Shelf paddles are 32 px
    and stand in the gutter, clear of the last column's Get.
31. **The JavaScript budget** is 575 KB, up from 550, for UI SDK (ADR 0049). Task 62 measures against it.
32. **Task 16f is done**, on `main`, on 2026-12-23 (ADR 0044's amendment): `deploy.yml` builds production and deploys it
    prebuilt through a Vercel OIDC policy, with no token. It does not lower the bill, as measured there.

33. **Where tests run** (the maintainer, 2026-12-23). Tests are still written before the code they cover. They run on
    the maintainer's Mac when the maintainer says it is free, and not on GitHub: its CI, E2E and Lighthouse workflows
    are switched off until the included minutes allow them again. A step below that says to run a command means that
    run. Glass is looked at in Safari on the iOS simulator, because Playwright's WebKit draws no backdrop filter at all.
34. **Search, share images and the installable app are complete** (the maintainer, 2026-12-23): Tasks 54a, 54b, 58a and
    58b. The favicon, the touch icon and the install icons are Task 10's.

35. **White on clear glass reads over any art** (2026-12-23). The approved shades over artwork stop at 62 % black on a
    card and 72 % at a header's foot, and white words on clear glass over white art then score 3.3 and 4.2. The artwork
    is not darkened for it: `material-clear` carries an under-layer of 35 % black inside its own shape, which gives 4.6
    and 5.5. At the top of a header, where the round buttons sit, the shade starts at 40 % and not at 8 %, so that a
    white glyph reaches 3:1. Tasks 32, 34, 40 and 46 each hold a test that computes it for white art: words 4.5:1, a
    glyph 3:1.
36. **The approved colours and corners are the tokens** (2026-12-23). §4.2's "the measured tokens win" was written
    against the canvas of October. The design approved on 2026-12-23 is newer and wins: `--primary`,
    `--primary-foreground`, `--card`, `--popover`, `--border`, `--muted`, `--accent` and `--muted-foreground` take its
    values, as long as every AA pair holds. Also from it: a card's headline on a desktop is 28/32 and does not use
    `text-header` (Task 32); the Get pill's word is 15 px on every device (Tasks 31 and 40); an icon's corner is 22.37
    %, a superellipse where the browser draws one (Task 31).
37. **An iPhone's own text size.** `-apple-system-body` makes the root 17 px at the default setting, so every rem would
    paint 6 % larger than approved. The type roles and the spacing unit carry a factor of 16/17 there. A page title is
    34 px on an iPhone at the default text size, and still grows with the reader's setting.

38. **Words on glass read over any page** (2026-12-23). Content of every brightness scrolls behind the bars, so each
    word on them reaches 4.5:1 and each glyph 3:1 with pure black and with pure white behind the glass, by a test that
    computes it from the stylesheet. `material-glass` itself stays as approved. The desktop sidebar has a fill of its
    own: light, white at 0.8 to 0.78; dark, `oklch(0.304 0 0 / 0.86)` to `oklch(0.193 0 0 / 0.86)`. The iPad's sidebar
    panel is thick glass. Where the key colour falls short as a word on glass (the current tab, "every store"), the word
    takes `--foreground` and its weight says it is current, while the glyph keeps the key colour. If a bar still falls
    short, it gets a fill of its own, the smallest that passes (Tasks 25, 27, 28 and 29).

39. **One store pill, one sheet** (2026-12-23, from the approved design; replaces what Tasks 26, 28, 29 and 46 say of
    Today's title). On a phone and an iPad every hub page's title has the store pill at its trailing end: the store's
    icon at 24 px, its short name, a chevron, 36 px tall with a 44 px target. There is no store chip under a title and
    no settings circle beside one. Where the row is too narrow, the pill gives up its name before the title wraps. It
    opens the store picker: "Get opens", a line that says what the choice does, a row for each store with its icon and
    what choosing it does, then Appearance, then a "Settings" row. Settings holds everything and stays at the sidebar's
    foot on a desktop and in the iPad's panel. Opened from Settings, the picker shows the stores alone. A store's name
    standing by itself is capitalised: "Every store", "Jeder Store". The sidebar lists Other last. Every sheet has a
    Close.

40. **The header's and the card's colour is the approved one** (2026-12-23). There is no glow behind an icon: it is not
    in the approved design, it paints over the name, and Safari on an iPhone cuts it to a square. This replaces Task
    34's glow. The coloured field behind an app is as vivid as approved: a white icon keeps the shade and the veil that
    AA needs, and the field's own saturation is raised instead, which changes nothing for white. A field that is off
    screen costs no paint.

41. **The image hosts come from the images** (2026-12-24, with Task 54a). `images:sync` ranked the hosts of the
    registry's feeds, and icons and screenshots mostly live elsewhere: 27.6 % of the catalogue's icons and 6.7 % of its
    first screenshots went through the image route, and the rest arrived at full size from their own hosts. It ranks the
    hosts of the catalogue's own artwork now, which covers 98.5 % and 98.6 % within the same fifty patterns.
42. **A page has no transition** (2026-12-24, after Task 38a). It is there at once, on every device. A page that slid
    lost what lies behind the clock and the address bar in Safari on iOS 27, on every push, and an app's page was empty
    until it ended. The slide also needed names on the bars and a way to hand on presses, covered toasts, and left an
    icon behind on a desktop. The tab bar's selection still moves from tab to tab, and is all that is pictured. This
    withdraws amendment 27, and redesign §4.4 says so. The app icon has no view-transition name any more.

## Global Constraints

- TDD: a failing test before every behaviour change (`superpowers:test-driven-development`); tests in `__tests__/`
  mirroring the source; vitest presets from `tooling/vitest`; HTTP mocked with MSW, never by replacing `fetch`.
- UI SDK only, imported by `packages/ui` alone (ADR 0049); no Base UI, no Radix, no `vaul`, no `lucide-react`; icons are
  Hugeicons through `packages/ui/src/components/icon.tsx`.
- `packages/ui/src/styles/globals.css` is the only definition of a design token. `DESIGN.md` is regenerated with
  `pnpm design:sync`, never hand-edited.
- Versions in the `pnpm-workspace.yaml` catalog; every manifest says `catalog:`. No barrel and no `index.*` file.
- Every component: strings as props, `data-slot` on every part, a story in both schemes, no axe violations.
- Every new string goes in every shipped locale's catalogue; publisher text is never translated.
- Glass layering (spec §4.2): overlays portal to `body`; no glass inside glass; no `z-index` wrapper around header
  glass; never animate `opacity` on a glass element.
- Only mature content blurs. Flags are labels, never filters.
- Words: "Get" for an app, "Add" for a source; the store switcher says "every store", "PAL", "Classic", "SideStore",
  "Feather", "LiveContainer".
- Nothing technical on screen (constraint 11). No absolute local path, home directory or machine name in a commit
  (constraint 12).
- A change to `@altshelf/core` or `@altshelf/cli` carries a changeset.
- `pnpm check` and `pnpm test` before every commit; `pnpm plan:status` after every task. Conventional Commits, scope
  from the enumerated list, subject at most 100 characters.
- No page reads `cookies()` or `headers()`: the store and the locale come from the path, so every response can be cached
  by its address (from Task 16b).
- Review sizes: a phone at 390 × 844 with touch, a tablet at 1180 × 820 with touch, and a desktop at 1440 × 900 with a
  mouse, each in both schemes.

## Review Focus

The inputs the spec implies but no feature test exercises, most likely to bite a reader first. Each has its test in the
task named.

1. **The chosen store's app is not installed.** The deep link opens nothing and the page simply stays. Expected: the
   toast with "Didn't open? Get <store>" stays while the page is visible, and never closes on a timer. Test in Task 41.
2. **German strings on a 320 px phone.** "Quellen" and the store names in the tab bar and the store switcher must not
   wrap or clip. Test in Task 26, at 320 × 568 with the `de` locale.
3. **A third-party image that fails.** News, header and screenshot URLs are unchecked and can 404 or hang. Expected: the
   editorial card and the spotlight fall back to their tint ground with the words still readable, and never show a
   broken-image glyph. Test in Task 32.
4. **No `backdrop-filter`, or Reduce Transparency on.** Expected: every material is solid, and the words on it still
   reach AA, including white words on clear glass over a white image. Test in Task 3.
5. **The store changes while Get is open, or the remembered store cannot install this app.** Expected: the flow shows
   "not for your store" with the switch, never a dead deep link. Test in Task 43.

---

# Phase A — the record

### Task 1: ADRs 0045–0049, the spec amendments and this plan

**Files.**

- Create:
  - `docs/adr/0045-the-app-store-on-every-screen-in-luma-and-liquid-glass.md` (amends 0042: the three chromes, the
    materials, the dark ground per chrome, iOS type on phone and tablet; it corrects 0042's stale sentence on `3xl` and
    `4xl`);
  - `docs/adr/0046-five-stores.md` (amends 0043: Feather and LiveContainer, `installLink`, `altstore-classic://`);
  - `docs/adr/0047-a-category-and-labels-for-every-app.md` (amends spec §9's labels: categories decided at index time,
    the feed's `nsfw`, flag suggestions);
  - `docs/adr/0048-every-page-from-the-edge.md` (amends 0043 and 0044: the store in the path, pages cached at the edge
    until the next deployment, prefetch on intent, prebuilt deploys). Task 16a fills in its measurements;
  - this plan.
- Modify: `docs/specs/2026-09-02-altshelf-design.md`:
  - §16 row 4 gains document 4e, and row 7 loses the brand deliverables;
  - §17 gains "Ask the AltStore team's agreement to a mark derived from theirs";
  - a pointer to the redesign spec is added at the head of §7.1, §9, §14, §19 and §20;
  - §0's decision table gains rows for the three ADRs.
- Modify: `docs/plans/2026-09-07-altshelf-m4d-static-catalogue.md`: Task 16 struck through, superseded by this plan's
  Tasks 16b and 16c.
- Modify: `docs/plans/PROGRESS.md` (generated).

- [x] Write ADRs 0045–0047, 0049, and 0048 with its decision pending Task 16a, in the house form (front matter with
      `title`, `status: accepted`, `date`, `decision`, `spec`, `amends`), each citing the redesign spec's section.
- [x] Amend the main spec as listed; keep its own wording elsewhere untouched.
- [x] `pnpm plan:status`; confirm `plan-progress.test.ts` passes.
- [x] `pnpm check`, then commit: `docs: the redesign as approved, on UI SDK — ADRs 0045 to 0049`.

---

# Phase A2 — UI SDK

### Task 1a: the vendored components nobody uses go

Moved here from Task 63, so nothing is migrated only to be deleted.

**Files.** Delete from `packages/ui/src/components/`: `aspect-ratio`, `avatar`, `checkbox`, `collapsible`, `command`,
`confirm-dialog`, `direction`, `scroll-area`, `select` and `sonner`, with their stories, tests and `docs/ui-drift`
entries, and the dependencies only they used (`cmdk`, `sonner`). Keep `popover`, `spinner`, `switch` and
`view-transition`: later tasks use them. (Task 38a removed `view-transition`: nothing had come to use it.)

- [x] Confirm each has no importer outside itself (`rg "components/<name>'"`, the stories and the app). One that has an
      importer stays, and is migrated in Task 1b or 1c.
- [x] Delete them. `pnpm check` (knip reports nothing new), `pnpm test`, `pnpm size-limit`; record the number.
- [x] Commit `chore(ui): delete the vendored components nothing uses`. Then `pnpm plan:status`.

### Task 1b: the controls on UI SDK

**Files.**

- Modify: `pnpm-workspace.yaml` (catalog: `@ui-sdk/react` at an exact version), `packages/ui/package.json`, and in
  `packages/ui/src/components/`: `button`, `button-group`, `badge`, `item`, `input`, `input-group`, `separator`,
  `label`, `field`, `switch`, `radio-group`, `tabs`, `toggle`, `toggle-group` and `tooltip`, whichever import Base UI.
- Modify: `packages/ui/src/styles/globals.css` (import `@ui-sdk/core/layer.css` before Tailwind, as its documentation
  says).
- Test: each component's existing test, `packages/ui/__tests__/components/`; write one for a component that has none.

**Interfaces.** Every component keeps its name, its parts, its props as consumers use them, its `data-slot`s and its
classes. `render` stays the way to change the element. `useRender` and `mergeProps` come from UI SDK's `primitive`
export. State attributes follow UI SDK's (`data-checked`, `data-selected`); classes and consumers move with them.

- [x] Read `node_modules/@ui-sdk/react/docs/` for each primitive first: `rendering.md`, `custom-parts.md`,
      `parts-and-composition.md`, `server-rendering.md` and the component's own page.
- [x] Failing tests: for each component, one that pins its keyboard behaviour, its accessible role and name, its
      `data-slot`s and `render` with a link. Where the test passes on Base UI already, that is the contract the move has
      to keep; add a conventions test, `'no component imports @base-ui/react'`, listing the ones still to move.
- [x] Move them one at a time, running that component's tests after each.
- [x] A server component that renders one of these still renders on the server: `button` and `item` gain no
      `'use client'` they did not have.
- [x] `pnpm check`, `pnpm test`, `pnpm --filter @altshelf/web test:stories`. Commit `feat(ui): the controls on UI SDK`.
      Then `pnpm plan:status`.

### Task 1c: the overlays on UI SDK, and Base UI leaves

**Files.**

- Modify in `packages/ui/src/components/`: `dialog`, `alert-dialog`, `sheet`, `drawer`, `popover`, `dropdown-menu`,
  `sidebar`, `responsive-dialog`, `responsive-alert-dialog`; and their consumers in `apps/web` where a prop's name
  changes.
- Modify: `lint/altshelf-style.mjs` (the `no-radix` rule bans `@base-ui/react` too) and its tests and fixtures;
  `pnpm-workspace.yaml` and `packages/ui/package.json` (`@base-ui/react` goes); `docs/ui-drift/`; `.size-limit.json`
  (575 KB, ADR 0049) and §7.10 of the main spec, dated.
- Test: the components' tests, `lint/__tests__/altshelf-style.test.ts`, `apps/web/__e2e-tests__/sheets.spec.ts`.

**Interfaces.** `ResponsiveDialog` and `ResponsiveAlertDialog` keep their parts, and set `presentation` in place of
rendering two trees. Overlays render in the browser's top layer, never inside the tree of what opened them.

- [ ] Failing tests: focus moves in and comes back to what opened it; Escape and a press outside close it; the page
      behind does not scroll; a phone sheet closes on a swipe down (e2e); the lint rule rejects `@base-ui/react`,
      re-exported and imported dynamically.
- [ ] Move them. Remove the dependency. The conventions test's list is empty.
- [ ] `pnpm check`, `pnpm test`, `pnpm e2e`, `pnpm size-limit` (record it), `pnpm ui:diff` (record the drift).
- [x] Commit `feat(ui): the overlays on UI SDK, and Base UI leaves the tree`. Then `pnpm plan:status`.

---

### Task 1d: tsrs, and Cloudflare's oxlint preset

The maintainer asked for both on 2026-12-23. The upgrade branch left them out, because each has to be measured and
nothing is measured on the maintainer's Mac (amendment 33).

- [x] On a branch of its own, a temporary workflow runs `tsc` and `tsrs` over every workspace and prints what only one
      of them reports, with both times. `tsrs` replaces `tsc` in the `typecheck` scripts when they agree. From oxlint
      1.92 an installed `tsrs` also takes over type-aware linting, so the same run compares the findings of
      `lint:check`.
- [x] The same workflow runs Cloudflare's preset beside ours and prints its findings per rule and per workspace. Take
      every rule that agrees with `docs/patterns/code-style.md`, and fix what it finds. A rule that contradicts the
      written style is listed in `oxlint.config` with the section it contradicts. The house plugin stays: the preset has
      nothing for §4 or §5. No finding is silenced with a comment.
- [x] Remove the workflow. Commit `chore(lint): Cloudflare's preset under the house rules, and tsrs for types`;
      `pnpm plan:status`.

**2026-12-24:** done, measured on the Mac with the maintainer's leave, since Actions had no minutes. `tsrs` 7.1.0 gave
the answers of `tsc` in half the time. The preset is at 0.3.0; sixteen of its rules are left out in `oxlint.config.ts`,
each with its reason. `text-encoding-identifier-case` is one of them because its fix rewrites a word of GitHub's API.
`docs/patterns/code-style.md` §12 and §13 say how to go back and how to add a rule.

---

# Phase B — the design system: device classes, materials, grounds, type

### Task 2: the three device classes

**Files.**

- Modify: `packages/ui/src/styles/globals.css`, after `@custom-variant dark` and before `:root`.
- Test: `apps/web/__tests__/conventions/stylesheet.test.ts`.
- Create: `apps/web/__e2e-tests__/device-class.spec.ts`.

**Interfaces.** Produces the Tailwind variants `phone:`, `tablet:` and `desktop:`, which every chrome task (25–30), the
dark ground (Task 5) and the type roles (Task 6) use. They are the redesign §4.1's media conditions, exactly:

```css
@custom-variant phone {
  @media (not ((width >= 1000px) and (hover: hover) and (pointer: fine))) and ((width < 740px) or (height < 600px)) {
    @slot;
  }
}
@custom-variant tablet {
  @media (width >= 740px) and (height >= 600px) and (not ((width >= 1000px) and (hover: hover) and (pointer: fine))) {
    @slot;
  }
}
@custom-variant desktop {
  @media (width >= 1000px) and (hover: hover) and (pointer: fine) {
    @slot;
  }
}
```

- [x] Failing conventions test, `describe('the device classes')`.
  - Each of the three `@custom-variant` blocks exists with exactly the query above (compare whitespace-normalised).
  - All three sit after `@custom-variant dark` and before `:root {`.
- [x] Failing e2e test, `device-class.spec.ts`:
  - **Setup.** It reads the three queries out of `globals.css` with one regex,
    `/@custom-variant (phone|tablet|desktop) \{\s*@media ([^{]+?) \{/g`. For each case it opens a context with
    `browser.newContext({ viewport, hasTouch, isMobile })`, sets a page that carries the viewport meta (a mobile browser
    lays out 980 px without it), and evaluates `matchMedia(query).matches` for all three.
  - **Assertion.** Exactly the expected one matches:
    - 390×844 touch: phone
    - 844×390 touch (iPhone landscape): phone
    - 1180×820 touch: tablet
    - 768×1024 touch: tablet
    - 1440×900 mouse: desktop
    - 1200×500 mouse: desktop
    - 900×800 mouse: tablet
    - 600×800 mouse: phone
  - **WebKit.** If Playwright's WebKit cannot report `pointer: coarse` under `isMobile`, the touch cases skip on WebKit
    with that sentence as the reason. They never skip on Chromium.
- [x] Run `pnpm --filter @altshelf/web test __tests__/conventions/stylesheet.test.ts` and
      `pnpm e2e device-class.spec.ts`. Both fail. Not seen to fail: this was built while tests could run only on GitHub.
- [x] Add the three blocks to `globals.css` with a comment citing redesign §4.1. The comment says an iPhone in landscape
      keeps the phone chrome because the tablet class needs 600 px of height.
- [x] Run both again. They pass.
- [x] `pnpm check`, then commit `feat(ui): the three device classes, phone, tablet and desktop, as custom variants`.
- [x] Run `pnpm plan:status`.

### Task 3: the materials

**Files.**

- Modify:
  - `packages/ui/src/styles/globals.css`
  - `packages/ui/src/components/button.tsx`
  - `apps/web/components/storefront/shelf.tsx` (lines 76 and 202)
  - `apps/web/components/storefront/feature-card.tsx` (line 118)
  - `apps/web/components/storefront/hero.tsx` (line 86)
  - `apps/web/components/storefront/menu-bar.tsx` (line 44)
  - `docs/ui-drift/button.md`
- Test:
  - `apps/web/__tests__/conventions/stylesheet.test.ts`
  - `packages/ui/__tests__/components/button.test.tsx`
  - `apps/web/__tests__/components/storefront/{shelf,feature-card,hero,menu-bar}.test.tsx`

**Interfaces.** Produces:

- `@utility material-glass`: the floating control layer (bars, the sidebar, sheets, dialogs, popovers, menus, toasts,
  chips, segmented tracks, search fields, and floating buttons on a solid ground).
- `material-clear`: over artwork, with white words.
- `material-tinted`: the primary action, with no blur.
- `material-thumb`: the segmented thumb.
- `protection-card` and `product-wash`: renamed, values unchanged.
- The `buttonVariants` variant `glass`, now on `material-clear`, and the new variant `tinted`.

- [x] Failing conventions tests, `describe('the materials (redesign §4.2, Appendix A)')`, reading each utility's block
      with the existing `utilityBlock` helper (moved to the top of the file):
  - **`material-glass`, light.** It declares
    `--material-fill: linear-gradient(180deg, oklch(1 0 0 / 0.78), oklch(1 0 0 / 0.56));`,
    `--material-rim: inset 0 1px 0 oklch(1 0 0 / 0.95), inset 0 -0.5px 0 oklch(1 0 0 / 0.4), inset 0 0 0 0.5px oklch(1 0 0 / 0.55);`,
    `--material-edge: oklch(0 0 0 / 0.07);` and
    `--material-shadow: 0 10px 30px oklch(0 0 0 / 0.1), 0 1px 3px oklch(0 0 0 / 0.06);`. It paints
    `background: var(--material-fill)`, `backdrop-filter: blur(22px) saturate(185%)`,
    `border: 0.5px solid var(--material-edge)` and `box-shadow: var(--material-rim), var(--material-shadow)`.
  - **`material-glass`, dark.** Its `&:is(.dark *)` block holds the dark values:
    - fill `linear-gradient(180deg, oklch(0.36 0 0 / 0.55), oklch(0.24 0 0 / 0.45))`;
    - rim
      `inset 0 1px 0 oklch(1 0 0 / 0.22), inset 0 -0.5px 0 oklch(1 0 0 / 0.06), inset 0 0 0 0.5px oklch(1 0 0 / 0.14)`;
    - edge `oklch(1 0 0 / 0.08)`;
    - shadow `0 12px 34px oklch(0 0 0 / 0.5), 0 1px 3px oklch(0 0 0 / 0.4)`;
    - `backdrop-filter: blur(24px) saturate(170%)`.
  - **`material-clear`.**
    - Fill `linear-gradient(180deg, oklch(1 0 0 / 0.3), oklch(1 0 0 / 0.12))`; dark
      `linear-gradient(180deg, oklch(1 0 0 / 0.18), oklch(1 0 0 / 0.06))`.
    - `backdrop-filter: blur(14px) saturate(170%)`.
    - Edge `oklch(1 0 0 / 0.25)`.
    - `box-shadow: inset 0 1px 0 oklch(1 0 0 / 0.5), 0 6px 18px oklch(0 0 0 / 0.18)`, through its locals.
    - `color: oklch(1 0 0)`.
  - **`material-tinted`.**
    - Fill `linear-gradient(180deg, oklch(0.58 0.09 196), oklch(0.47 0.09 200))`; dark
      `linear-gradient(180deg, oklch(0.79 0.08 172), oklch(0.68 0.08 175))`.
    - Rim `inset 0 1px 0 oklch(1 0 0 / 0.45), inset 0 0 0 0.5px oklch(1 0 0 / 0.25)`; dark
      `inset 0 1px 0 oklch(1 0 0 / 0.5), inset 0 0 0 0.5px oklch(1 0 0 / 0.3)`.
    - Glow `0 6px 16px oklch(0.5 0.09 199 / 0.32)`; dark `0 6px 18px oklch(0.72 0.08 173 / 0.28)`.
    - `color: var(--primary-foreground)`.
    - No `backdrop-filter`.
  - **`material-thumb`.** Fill `linear-gradient(180deg, oklch(1 0 0), oklch(0.97 0 0))`; dark
    `linear-gradient(180deg, oklch(0.52 0 0), oklch(0.42 0 0))`; shadow
    `0 2px 8px oklch(0 0 0 / 0.12), inset 0 1px 0 oklch(1 0 0 / 0.6)`.
  - **Fallbacks, in `material-glass` and `material-clear`:**
    - `@media (prefers-reduced-transparency: reduce)` and `@supports not (backdrop-filter: blur(1px))` both set
      `backdrop-filter: none`. `material-glass` falls back to `background: var(--popover)`; `material-clear` to
      `background: oklch(0 0 0 / 0.55)`, which keeps white words readable over art.
    - `@media (prefers-contrast: more)` sets `border: 1px solid var(--border)`.
  - **The fallbacks stay readable.** In `token-contrast.test.ts`,
    `'every material's solid fallback keeps its words at AA'`: `--popover-foreground` on `--popover` reaches 4.5:1 in
    both schemes; white on `oklch(0 0 0 / 0.55)` composited over pure white (the worst art) reaches 4.5:1 (it is about
    4.7:1; the 0.4 the canvas used gives 2.9:1 and fails).
  - **No `-webkit-backdrop-filter`.** The source has none: Lightning CSS writes the prefix, and a hand-written pair
    collapses to one prefix set (spec note).
  - **The utility list** becomes:
    `…'artwork-stroke', 'material-glass', 'material-clear', 'material-tinted', 'material-thumb', 'protection-card', 'product-wash', 'hero-gradient', …`.
    The five `backdrop-material*` names are gone.
  - **The box-shadow rule** also allows `var(--material-rim), var(--material-shadow)` and `var(--material-shadow)`, with
    a comment saying why: a material's depth is declared once, inside its utility.
  - **The bar assertion** at line 265 is replaced. The phone bar now paints `material-glass` until Task 26 deletes it.
- [x] Failing component tests.
  - `button.test.tsx`:
    - `glass` contains `material-clear`, `rounded-full`, `font-bold` and `text-white`, and no `bg-white/25`.
    - `tinted` contains `material-tinted`, `rounded-full` and `font-semibold`.
  - The shelf paddle has `material-glass`; the dots pill has `material-clear`.
  - The feature card's protection has `protection-card`.
  - The hero wash has `product-wash`.
  - The menu bar has `material-glass`.
- [x] Run `pnpm --filter @altshelf/web test __tests__/conventions/stylesheet.test.ts __tests__/components/storefront`
      and `pnpm --filter @altshelf/ui test __tests__/components/button.test.tsx`. They fail. Not seen to fail: this was
      built while tests could run only on GitHub.
- [x] Write the four `@utility material-*` blocks in `globals.css`, after `artwork-stroke`. The comment above them cites
      redesign §4.2 and its layering rules, and says never to animate `opacity` on a glass element.
- [x] Rename `backdrop-material-card` to `protection-card` and `backdrop-material-hero` to `product-wash`, keeping their
      values. Delete `backdrop-material`, `-thick` and `-bar`.
- [x] Update `button.tsx`:
  - `glass` becomes
    `rounded-full font-bold text-white material-clear transition-[filter] duration-150 ease-out hover:brightness-110 active:brightness-95`.
  - Add `tinted`:
    `rounded-full font-semibold material-tinted transition-[filter] duration-150 ease-out hover:brightness-105 active:brightness-95`.
- [x] Migrate the consumers in their listed lines, then record the button drift in `docs/ui-drift/button.md`.
- [x] Run both again. They pass. Also run `pnpm --filter @altshelf/web test __tests__/conventions/one-scrim.test.ts`:
      the scrim's `backdrop-blur-sm` is not a material and stays (until 2026-12-24, when the scrim stopped blurring).
- [x] `pnpm check`, `pnpm design:sync`, then commit
      `feat(ui): the glass materials, clear and tinted, replace the App Store's material utilities`.
- [x] Run `pnpm plan:status`.

### Task 4: the radii — the stale comment and the sheet's corner

**Files.** Modify `packages/ui/src/styles/globals.css` (lines 194–204) and
`docs/adr/0042-the-design-system-is-the-app-stores.md` (a note pointing at ADR 0045, written in Task 1). Test
`apps/web/__tests__/conventions/stylesheet.test.ts`.

**Interfaces.** Produces `rounded-5xl` (38 px): the iPhone sheet's corner, which Tasks 35 and 40 use.

- [x] Failing tests:
  - "declares the App Store's radii" expects `'5xl': '38px'` beside the existing steps.
  - The `@theme` list test includes `radius-5xl`.
  - The `@theme` comment no longer contains the phrase "is the pill".
- [x] Run `pnpm --filter @altshelf/web test __tests__/conventions/stylesheet.test.ts`. It fails. Not seen to fail: this
      was built while tests could run only on GitHub.
- [x] Add `--radius-5xl: 38px;`. Rewrite the comment: `3xl` (28) is Luma's menu and popover corner, `4xl` (32) is its
      card and dialog, and `5xl` (38) is the iPhone sheet, inset 8 px from a 46 px screen corner. Update the matching
      sentence in the test's JSDoc.
- [x] Run it again. It passes. Run `pnpm design:sync`.
- [x] `pnpm check`, then commit `feat(ui): Luma's corners named for what they shape, and the iPhone sheet's 38px`.
- [x] Run `pnpm plan:status`.

### Task 5: the dark page ground follows the chrome

**Files.**

- Modify: `packages/ui/src/styles/globals.css`, adding a block after the `prefers-contrast` block.
- Test:
  - `apps/web/__tests__/conventions/stylesheet.test.ts`
  - `apps/web/__tests__/conventions/token-contrast.test.ts`
  - `apps/web/__tests__/conventions/token-oklch.test.ts`

**Interfaces.** Consumes the desktop query from Task 2. Produces a black dark ground under the iPhone and iPad chromes;
Task 11's `themeColor` and the chromes (Task 26) read the same value.

- [x] Failing stylesheet test, "paints one page ground per scheme per chrome". It replaces "…at every width" and
      asserts:
  - `tokensInMedia(css, 'not ((width >= 1000px) and (hover: hover) and (pointer: fine))', 'dark')['--background']` is
    `'oklch(0 0 0)'`.
  - That media query is the negation of the desktop variant's query, read from the `@custom-variant desktop` block.
  - `tokensInMedia(css, <same>, 'light')` is `{}`: the light ground is one value everywhere.
  - No other `@media` block declares `--background`.
- [x] Failing contrast test. Every AA pair whose ground is `--background` also reaches AA on `#000000`, resolving the
      translucent foregrounds against black. The dark page constant gains `PHONE_DARK: '#000000'`.
- [x] Run `pnpm --filter @altshelf/web test __tests__/conventions`. It fails. Not seen to fail: this was built while
      tests could run only on GitHub.
- [x] Add the block, with a comment citing redesign §4.2 (the iOS App Store's dark page is black; the desktop keeps
      `apps.apple.com`'s measured `#151515`):

```css
@media (not ((width >= 1000px) and (hover: hover) and (pointer: fine))) {
  .dark {
    --background: oklch(0 0 0); /* #000000 — the iOS App Store's dark page */
  }
}
```

- [x] Run it again. It passes. `token-oklch.test.ts` reads the hex in the comment, so add the black ground to its cases
      if it enumerates media blocks.
- [x] `pnpm design:sync`, `pnpm check`, then commit
      `feat(ui): the dark page is black under the iPhone and iPad chromes`.
- [x] Run `pnpm plan:status`.

### Task 6: the type roles follow the chrome

**Files.**

- Modify: `packages/ui/src/styles/globals.css` (lines 368–426, and the file's header comment at line 13).
- Test: `apps/web/__tests__/conventions/stylesheet.test.ts`, `describe('the type roles')`.

**Interfaces.** The role names are unchanged, so no consumer edits a class. The sizes become the iOS App Store's under
the iPhone and iPad chromes, and `apps.apple.com`'s under `desktop:`.

| Role          | Phone and tablet (base) | Desktop (`@variant desktop`, §20.4 unchanged) | Its consumers' meaning                |
| ------------- | ----------------------- | --------------------------------------------- | ------------------------------------- |
| `header`      | 28/32                   | 34/40                                         | hero and product titles               |
| `large-title` | 34/41                   | 26/32                                         | the page title                        |
| `title-1`     | 20/25                   | 22/26                                         | ribbon figures, ranks                 |
| `title-2`     | 22/28                   | 17/22                                         | section headers, tile and news titles |
| `title-3`     | 16/21                   | 15/20                                         | a lockup's name, sidebar rows         |
| `headline`    | 15/20                   | 13/16                                         | chips, search-card names              |
| `body`        | 15/20                   | 13/16                                         | body                                  |
| `callout`     | 13/17                   | 12/15                                         | subtitles and meta                    |
| `subhead`     | 11/13                   | 11/14                                         | ribbon labels                         |
| `footnote`    | 10/12                   | 10/13                                         | tab labels                            |
| `caption`     | 10/12                   | 10/13                                         | —                                     |

**As built (2026-12-23).** Four desktop pairs are the approved ones, not §20.4's: `large-title` 28/34, `title-2` 20/26,
`body` 15/22 and `callout` 13/17 (redesign spec, amendment 10).

- [x] Failing tests. The `ROLES` table becomes `{ role: { base: [px, px], desktop: [px, px] } }` with the values above.
      For each role, the block's base declares `font-size` and `line-height` in rem from `base`, and contains
      `@variant desktop {` with the `desktop` pair. "Sets no weight" stays.
- [x] Run `pnpm --filter @altshelf/web test __tests__/conventions/stylesheet.test.ts`. It fails. Not seen to fail: this
      was built while tests could run only on GitHub.
- [x] Rewrite the eleven role utilities: base values, then `@variant desktop { … }`. If Tailwind rejects `@variant`
      inside `@utility`, use the desktop media query from Task 2 literally, and pin that string in the test instead.
      Rewrite the header comment's "the website uses one scale" sentence to cite redesign §4.2.
- [x] Run it again. It passes.
- [ ] Capture the Today, App and Source pages at 390 and 1440. Check the phone sizes against the canvas boards
      `PhoneToday`, `PhoneApp` and `PhoneSource`. A change to the table needs a recorded reason in the test's comment.
- [x] `pnpm design:sync`, `pnpm check`, then commit
      `feat(ui): the type roles are iOS's under the iPhone and iPad chromes`.
- [x] Run `pnpm plan:status`.

### Task 7: Phase B gate and `DESIGN.md`

**Files.** Modify `DESIGN.md` (prose only: Overview, Typography, Layout, Elevation & Depth, Shapes). The frontmatter is
regenerated by `pnpm design:sync`. Test `apps/web/__tests__/conventions/design-document.test.ts` (heading order
unchanged).

- [x] Rewrite the prose:
  - **Overview:** the three chromes by device class.
  - **Layout:** the three variants and their queries; §19.1's 640/1024 split and the sidebar from `sm` are gone.
  - **Typography:** the two columns of roles.
  - **Elevation & Depth:** the four materials, where each goes, and the four layering rules of redesign §4.2.
  - **Shapes:** `3xl`, `4xl` and `5xl` by what they shape, and the icon squircle for apps and sources alike.
- [ ] `pnpm design:sync`, `pnpm design:lint`, `pnpm check`, `pnpm test`.
- [ ] `pnpm e2e device-class.spec.ts layout.spec.ts`. `layout.spec.ts` is still today's matrix until Task 26. Fix
      anything Phase B broke, and change nothing else.
- [ ] Capture Today, Apps, an App and a Source at 390 (touch), 1180 (touch) and 1440, in both schemes. On a phone or
      tablet in dark the page is black; on a desktop in dark it is `#151515`.
- [x] Commit `docs: DESIGN.md describes the device classes, the materials and the per-chrome type`.
- [ ] Run `pnpm plan:status`.

---

# Phase C — the brand: the cabinet in code

### Task 8: the mark's geometry

**Files.**

- Create: `packages/ui/src/brand/mark.ts`.
- Modify: `packages/ui/package.json` (`exports`: `"./brand/mark": "./src/brand/mark.ts"`).
- Test: `packages/ui/__tests__/brand/mark.test.ts`.

**Interfaces.** Produces:

```ts
export interface Point {
  x: number
  y: number
}
export interface Rect {
  x: number
  y: number
  width: number
  height: number
  radius: number
}
export type MarkVariant = 'full' | 'small'
export interface MarkPaths {
  viewBox: '0 0 100 100'
  frame: string
  tiles: string
}
export const MARK_GEOMETRY: Readonly<
  Record<
    MarkVariant,
    {
      stroke: number
      shelves: readonly { y: number; thickness: number }[]
      rows: readonly { count: number; size: number }[]
      gap: number
      lift: number
    }
  >
>
export function profileRadius(theta: number): number
export function outerContour(samples: number): Point[]
export function innerContour(variant: MarkVariant, samples: number): Point[]
export function tileRects(variant: MarkVariant): Rect[]
export function markPaths(variant: MarkVariant, options?: { samples?: number }): MarkPaths
```

`MARK_GEOMETRY` holds spec §8's numbers:

- `full`: stroke 7.0; shelves at y 53 and 71, 4.4 thick; rows 3 × 10.8 and 2 × 9.8; gap 2.4; lift 1.5.
- `small`: stroke 8.4; shelves at y 52.5 and 70.5, 5.6 thick; rows 3 × 12.6 and 2 × 11.4; gap 3.0; lift 1.6.

`frame` is the outer contour, the inner contour and both shelves, drawn with `fill-rule="evenodd"`. `tiles` is the five
rounded rectangles.

**As built (2026-12-23).** `frame` paints exactly that shape, but writes the outer contour and the three openings the
shelves leave, not the shelves themselves: a shelf's ends lie on the wall, and the 512 px icon showed a hairline there.
The openings are cut at the shelves' edges on the drawn curve, so the 8 scanlines are gone.

- [x] Failing tests:
  - **The profile.**
    - `profileRadius(0)` is close to 45 (two places).
    - `profileRadius(Math.PI / 4)` is close to 33.82: the waist is 0.752 of the tip.
    - It is four-fold symmetric: for 100 samples, `profileRadius(θ + π/2)` is close to `profileRadius(θ)`.
    - It mirrors: `profileRadius(-θ)` is close to `profileRadius(θ)`.
  - **The inner contour** at 2,900 samples:
    - For both variants, every point lies at `stroke ± 0.05` from the outer contour, measured to a 2,900-sample
      polyline.
    - No two non-adjacent segments intersect.
  - **The tiles** (`tileRects`):
    - `full`, top row: three tiles of 10.8 with bottoms at 51.5, x from 31.4 in steps of 13.2. Bottom row: two tiles of
      9.8 with bottoms at 69.5, at x 39 and 51.2.
    - `small`, top row: three tiles of 12.6 with bottoms at 50.9, starting at x 28.1. Bottom row: two tiles of 11.4 with
      bottoms at 68.9, at x 37.1 and 51.5.
    - Every radius is 22.37 % of its tile's size; 10.8 gives 2.416.
    - Every corner of every tile lies inside the inner contour (point in polygon).
  - **The path.**
    - `markPaths('small').frame` is at most 4,000 characters.
    - Fidelity: `outerContour(64)` stays within 0.1 of `profileRadius` at 1,000 angles, measured on the Catmull-Rom
      curve through those samples. Export a `curvePoint` helper for the test if needed.
- [x] Run `pnpm --filter @altshelf/ui test __tests__/brand/mark.test.ts`. It fails: no module. Not seen to fail: this
      was built while tests could run only on GitHub.
- [x] Implement `mark.ts`. The approach (the signature doesn't fix it):
  - **The profile.**
    `r(θ) = 45 · (0.8677 + 0.1291·cos4θ + 0.0105·cos8θ − 0.0047·cos12θ − 0.0025·cos16θ − 0.0002·cos20θ)`, centred on
    (50, 50), with θ measured from +x.
  - **The inner contour.** Offset each outer sample along the inward unit normal by the stroke. The normal comes from
    the analytic derivative of `r(θ)`. No polygon library.
  - **Closed curves.** Turn samples into a closed curve with Catmull-Rom splines converted to cubic Béziers, writing
    coordinates to two decimals.
  - **A shelf.** The region of the inner contour between `y` and `y + thickness`. Its top and bottom edges are straight;
    its ends follow the inner wall, sampled on 8 scanlines.
  - **The tiles.** Rounded rectangles drawn with SVG arc commands.
  - **Samples.** The default is 64.
  - **The file's comment.** Cite spec §8 and the user's choice of 2026-10-17, and say the small variant keeps both
    shelves because a one-shelf simplification was rejected.
- [x] Run it again. It passes.
- [x] `pnpm check`, then commit `feat(ui): the cabinet mark's geometry, from AltStore's traced profile`.
- [x] Run `pnpm plan:status`.

### Task 9: `LogoMark` and the wordmark

**Done in two parts.** The palette, `LogoMark`, their tests and their stories on 2026-12-23, the wordmark on 2026-12-24,
once the maintainer had allowed the font. What differs from the steps below:

- The menu bar had gone by then, so the sidebar's is the only lockup.
- The word is 15 px tall in it (`h-3.75`), not `h-5`: the design approved on 2026-12-23 sets it in 20 px type, and the
  outline is 0.76 of its em.
- `opentype.js` is 2.0.2, with `@types/opentype.js`, because it brings no types.
- The share cards draw the same outline (`apps/web/modules/hub/og-card.ts`).

**Files.**

- Create:
  - `packages/ui/src/brand/palette.ts`
  - `packages/ui/src/brand/logo-mark.tsx`
  - `packages/ui/src/brand/wordmark.tsx`
  - `packages/ui/src/brand/wordmark-path.ts` (generated)
  - `packages/ui/scripts/wordmark.ts`
  - `packages/ui/src/brand/fonts/m-plus-rounded-1c-800.subset.ttf`
  - `packages/ui/src/brand/fonts/OFL.txt`
  - `packages/ui/stories/brand.stories.tsx`
- Modify:
  - `packages/ui/package.json` (exports `./brand/palette`, `./brand/logo-mark`, `./brand/wordmark`; script
    `wordmark:build`; dev dependency `opentype.js: catalog:`)
  - `pnpm-workspace.yaml` (catalog `opentype.js: 2.0.0`)
  - the root `package.json` (`"wordmark:build": "node packages/ui/scripts/wordmark.ts"`)
  - `apps/web/components/storefront/sidebar.tsx` (the lockup, line 304)
  - `apps/web/components/storefront/menu-bar.tsx` (line 70)
  - `apps/web/stories/storefront/store-menu.stories.tsx` (line 26)
  - `packages/ui/src/styles/globals.css` (delete `--font-wordmark`)
  - `DESIGN.md` (Typography: the wordmark is drawn, not typeset; STiX's Chakra Petch lockup moves to single-source mode,
    milestone 8)
- Delete: `apps/web/components/storefront/wordmark.tsx`, `apps/web/stories/storefront/wordmark.stories.tsx` and
  `apps/web/__tests__/components/storefront/wordmark.test.tsx`.
- Test:
  - `packages/ui/__tests__/brand/palette.test.ts`
  - `packages/ui/__tests__/brand/logo-mark.test.tsx`
  - `packages/ui/__tests__/brand/wordmark.test.tsx`
  - `packages/ui/__tests__/scripts/wordmark.test.ts`
  - `apps/web/__tests__/conventions/stylesheet.test.ts` (the `@theme` list drops `font-wordmark`)
  - the sidebar and menu-bar tests

**Interfaces.**

```ts
// palette.ts — the brand's own colours. Not theme tokens: they paint the icon and the mark's 'icon' tone only.
export interface BrandColour {
  oklch: string
  hex: string
}
export const BRAND_PALETTE: {
  default: { groundTop: BrandColour; groundBottom: BrandColour; frame: BrandColour; tiles: BrandColour }
  light: { groundTop: BrandColour; groundBottom: BrandColour; frame: BrandColour; tiles: BrandColour }
  dark: { groundTop: BrandColour; groundBottom: BrandColour; frame: BrandColour; tiles: BrandColour }
  tinted: { groundTop: BrandColour; groundBottom: BrandColour; frame: BrandColour; tiles: BrandColour }
}
// logo-mark.tsx
export function LogoMark(props: {
  size: number
  variant?: MarkVariant
  tone?: 'key' | 'icon' | 'mono'
  title?: string
  className?: string
}): JSX.Element
// wordmark.tsx
export function Wordmark(props: { title?: string; className?: string }): JSX.Element
```

The palette's oklch values come from the canvas's `BrandFinal` board:

- `default`: ground `oklch(0.34 0.045 208)` → `oklch(0.17 0.03 222)`; frame `oklch(0.93 0.075 168)`; tiles
  `oklch(0.85 0.095 171)`.
- `light`: ground `oklch(1 0 0)` → `oklch(0.95 0.01 190)`; frame `oklch(0.5 0.0888 198.88)`; tiles
  `oklch(0.56 0.09 196)`.
- `dark`: ground `oklch(0 0 0)` (both stops); frame `oklch(0.88 0.1 170)`; tiles `oklch(0.8 0.11 172)`.
- `tinted`: ground `oklch(0.3 0 0)` → `oklch(0.16 0 0)`; frame `oklch(0.92 0 0)`; tiles `oklch(0.82 0 0)`.

`LogoMark` uses the small variant below 60 px unless `variant` says otherwise. Its tones:

- `key`: `fill-primary` on both paths;
- `icon`: the default palette's frame and tiles, as hex;
- `mono`: `fill-current` on both.

With `title` it is `role="img"` with that `aria-label`; without, `aria-hidden`. Both components carry `data-slot`
(`logo-mark`, `brand-wordmark`).

- [x] Failing tests:
  - **The palette.** Each `hex` equals culori's sRGB hex of its `oklch` (the `og-tint` pattern).
  - **`LogoMark`:**
    - `size={28}` renders the small variant's `frame`, at `width` and `height` 28.
    - `size={96}` renders the full variant.
    - `tone='key'` puts `fill-primary` on both paths.
    - The frame path has `fill-rule="evenodd"`.
    - `title='AltShelf'` gives `role="img"` and an accessible name; with no title it is `aria-hidden`.
  - **`Wordmark`.** It renders one `path` from `WORDMARK.d` in `fill-current`, and its accessible name is "AltShelf".
  - **The drift test** (`scripts/wordmark.test.ts`). `buildWordmark()`, exported by the script, returns exactly the
    committed `wordmark-path.ts` source.
  - **The sidebar and menu bar** render `[data-slot="logo-mark"]` and `[data-slot="brand-wordmark"]` in place of
    `[data-slot="wordmark"]`.
  - **The `@theme` list** has no `font-wordmark`.
- [x] Run `pnpm --filter @altshelf/ui test __tests__/brand __tests__/scripts/wordmark.test.ts` and
      `pnpm --filter @altshelf/web test __tests__/components/storefront __tests__/conventions/stylesheet.test.ts`. They
      fail.
- [x] Vendor the font:
  - Take M PLUS Rounded 1c ExtraBold from the Google Fonts release (`ofl/mplusrounded1c`) and subset it to basic Latin
    with
    `pyftsubset MPLUSRounded1c-ExtraBold.ttf --unicodes=U+0020-007E --output-file=m-plus-rounded-1c-800.subset.ttf`.
  - Commit it with its `OFL.txt`.
  - It is read only by the script, never served.
- [x] Write `scripts/wordmark.ts`:
  - `export function buildWordmark(): string`.
  - It parses the subset with `opentype.js` and lays out "AltShelf" at size 100 with kerning and
    `letterSpacing: -0.025`, then writes the path with `toPathData(2)`.
  - The output is a TypeScript module: a "generated by packages/ui/scripts/wordmark.ts — do not edit" comment, then
    `export const WORDMARK = { viewBox, d } as const`, with the viewBox from the path's bounding box.
  - Run as `main`, it writes `wordmark-path.ts`.
  - Run `pnpm wordmark:build`.
- [x] Implement `palette.ts`, `logo-mark.tsx` and `wordmark.tsx`. Swap the lockups in `sidebar.tsx` and `menu-bar.tsx`
      for `<LogoMark size={28} tone='key' />` plus `<Wordmark className='h-5' />`; the link keeps its `aria-label`.
      Delete the storefront `Wordmark`, its story and its test, then `--font-wordmark`.
- [x] Write `brand.stories.tsx`:
  - `LogoMark` at 16, 28, 64 and 256 in every tone;
  - `Wordmark` at three heights;
  - in both schemes.
- [x] Run everything again. It passes.
- [x] `pnpm design:sync` (the frontmatter's `typography.wordmark` goes), `pnpm check`, `pnpm test`.
- [x] Commit `feat(ui): the cabinet mark and the AltShelf wordmark as components`.
- [x] Run `pnpm plan:status`.

### Task 10: the icon and the raster assets

**Files.**

- Create:
  - `packages/ui/src/brand/icon.ts`
  - `apps/web/scripts/brand-assets.ts`
  - `apps/web/app/icon.svg`
  - `apps/web/app/apple-icon.png`
  - `apps/web/public/icons/icon-192.png`, `icon-512.png` and `maskable-512.png`
- Modify:
  - `packages/ui/package.json` (export `./brand/icon`)
  - `apps/web/app/favicon.ico` (replaced)
  - `apps/web/package.json` (script `"brand:build": "node scripts/brand-assets.ts"`)
  - the root `package.json` (`"brand:build": "pnpm --filter @altshelf/web brand:build"`)
  - `packages/ui/stories/brand.stories.tsx` (the four appearances)
- Test: `packages/ui/__tests__/brand/icon.test.ts` and `apps/web/__tests__/conventions/brand-assets.test.ts`.

**Interfaces.**

```ts
// icon.ts
export type IconAppearance = 'default' | 'light' | 'dark' | 'tinted'
export function brandIconSvg(options: {
  appearance: IconAppearance
  shape: 'squircle' | 'square'
  variant?: MarkVariant // default 'full'
  markScale?: number // share of the icon the mark's 100-unit box takes; default 0.72 (the canvas: 738 of 1024)
  samples?: number // passed to markPaths; default 256
}): string // a complete SVG document, viewBox 0 0 1024 1024, hex colours only
// brand-assets.ts
export function buildBrandAssets(): Promise<ReadonlyMap<string, Uint8Array>> // keys are repo-relative paths
```

**The ground.** A linear gradient at 165°, from `groundTop` to `groundBottom`. For `squircle`, a 1024 rect with a 22.37
% corner radius (229 px) and transparent corners. For `square`, full bleed: iOS rounds the touch icon itself, and
maskable icons must reach the edge. The mark is centred.

**What the script writes:**

| File                                     | Size   | Shape and mark                                        | Budget  |
| ---------------------------------------- | ------ | ----------------------------------------------------- | ------- |
| `apps/web/app/icon.svg`                  | —      | squircle, small mark, `markScale: 0.8`, `samples: 64` | ≤ 8 KB  |
| `apps/web/app/apple-icon.png`            | 180    | square                                                | ≤ 25 KB |
| `apps/web/app/favicon.ico`               | 48, 32 | as `icon.svg`, a PNG drawn at each size               | ≤ 12 KB |
| `apps/web/public/icons/icon-192.png`     | 192    | squircle                                              | ≤ 20 KB |
| `apps/web/public/icons/icon-512.png`     | 512    | squircle                                              | ≤ 60 KB |
| `apps/web/public/icons/maskable-512.png` | 512    | square, `markScale: 0.72`                             | ≤ 60 KB |

At 0.72 the mark's tips reach 332 px from the centre at 1024, inside the maskable safe circle's 410.

- [x] Failing tests:
  - **`brandIconSvg`:**
    - The SVG has `viewBox="0 0 1024 1024"`.
    - `squircle` has an `rx` of 229 and `square` has none.
    - The default appearance's ground uses `BRAND_PALETTE.default.groundTop.hex` and `.groundBottom.hex`.
    - No `oklch(` appears anywhere: rasterisers read hex.
    - The mark's `<g>` is translated by `1024 × (1 − markScale) / 2`, so 143.36 at 0.72.
  - **`brand-assets.test.ts`:**
    - Each PNG's IHDR width and height match the table, and `favicon.ico`'s two entries are 48 and 32, each a PNG drawn
      at that size (amended on 2026-12-23, from one image of 48).
    - Every file is under its budget.
    - The drift check: `await buildBrandAssets()` equals the committed `icon.svg` to the byte, and each raster to within
      3 levels of 255 per channel. Amended on 2026-12-23: the files are built on a Mac and checked on Linux, where
      floating-point rounding may differ.
- [x] Run `pnpm --filter @altshelf/ui test __tests__/brand/icon.test.ts` and
      `pnpm --filter @altshelf/web test __tests__/conventions/brand-assets.test.ts`. They fail. Not seen to fail: this
      was built while tests could run only on GitHub.
- [x] Implement `icon.ts`.
- [x] Implement `brand-assets.ts`:
  - One `Renderer` from `@takumi-rs/core`.
  - Each raster is
    `renderer.render(container({ style: { width, height }, children: [image({ src: svgDataUri, width, height })] }), { width, height, format })`.
  - `format` is `'png'`. The favicon's directory is written by the script around its two PNGs, because Takumi's `'ico'`
    holds one.
  - It writes `icon.svg` as text.
  - **If Takumi does not decode an SVG source, stop and record it in this task.** A second rasteriser needs an ADR.
- [x] Run `pnpm brand:build` twice and compare hashes. If Takumi's encoder is not byte-stable, the drift check compares
      decoded pixels instead. Record which one in the test's comment.
- [x] Run the tests again. They pass. Add the four appearances to `brand.stories.tsx` as `<img>`s of `brandIconSvg`'s
      data URIs.
- [x] `pnpm check`, then commit
      `feat(web): the AltShelf icon, touch icon, favicon and install icons, generated from the mark`.
- [x] Run `pnpm plan:status`.

### Task 11: the manifest, the head and the Open Graph card

**Files.**

- Modify:
  - `apps/web/app/manifest.ts`
  - `apps/web/app/[locale]/layout.tsx` (the `metadata` export, and a new `viewport` export)
  - `apps/web/modules/hub/og-card.ts`
- Test:
  - `apps/web/__tests__/app/manifest.test.ts` (create)
  - `apps/web/__tests__/app/layout.test.tsx`
  - `apps/web/__tests__/modules/hub/og-card.test.ts`
  - `apps/web/__e2e-tests__/head.spec.ts` (create)

**Interfaces.** Produces the head the PWA (Tasks 56–59) builds on: `viewport.viewportFit` `'cover'`, the theme colour
per scheme, and `metadata.appleWebApp`. Part-5 does not add them again.

**As built (2026-12-23).** The card now sets `display: 'flex'`, so its three lines no longer run together. That was the
first of Task 54a's tests, and it is written here.

- [x] Failing tests:
  - **`manifest.test.ts`.** `manifest()` returns `theme_color: '#f5f5f7'`, `background_color: '#f5f5f7'`,
    `display: 'standalone'`, and these `icons`:
    - `{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }`
    - `{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }`
    - `{ src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }`
  - **`layout.test.tsx`.**
    - `viewport.themeColor` equals
      `[{ media: '(prefers-color-scheme: light)', color: '#f5f5f7' }, { media: '(prefers-color-scheme: dark)', color: '#000000' }]`.
    - `viewport.viewportFit` is `'cover'`.
    - `metadata.appleWebApp` equals `{ capable: true, title: 'AltShelf', statusBarStyle: 'default' }`. Amended on
      2026-12-23 from `'black-translucent'`, which draws a white clock over the light page; Task 59 wants the status bar
      legible in both schemes.
  - **`og-card.test.ts`.** The card holds an image node whose `src` is an `image/svg+xml` data URI made by
    `brandIconSvg({ appearance: 'default', shape: 'squircle', samples: 64 })`, 120 px square, before the title.
  - **`head.spec.ts`**, on `/`:
    - `link[rel="icon"][type="image/svg+xml"]` exists;
    - `link[rel="apple-touch-icon"]` points at `/apple-icon.png`;
    - `meta[name="theme-color"][media="(prefers-color-scheme: dark)"]` has `content="#000000"`;
    - the viewport meta contains `viewport-fit=cover`;
    - `GET /manifest.webmanifest` lists the three icons, and each returns 200 with `image/png`.
- [x] Run `pnpm --filter @altshelf/web test __tests__/app __tests__/modules/hub/og-card.test.ts` and
      `pnpm e2e head.spec.ts`. They fail. Not seen to fail: this was built while tests could run only on GitHub.
- [x] Implement:
  - The manifest. Its comment's "Milestone 7 draws the real one" becomes a pointer to Task 10.
  - `export const viewport: Viewport` in the layout.
  - `appleWebApp` in `metadata`.
  - `ogCard`'s image node: a `row` container holding the icon and the title column. `KEY_COLOUR` and the `og-tint` test
    are unchanged.
- [x] Run them again. They pass.
- [x] `pnpm check`, then commit `feat(web): the manifest, the head and the share card carry the cabinet`.
- [x] Run `pnpm plan:status`.

### Task 12: Phase C gate

- [ ] `pnpm check`, `pnpm test`, `pnpm e2e head.spec.ts layout.spec.ts storefront.spec.ts`, `pnpm size-limit`.
- [ ] Look at the mark in a real browser:
  - in the sidebar at 28 px;
  - as the tab icon at 16 px (`icon.svg`) in Chromium and Safari, and `favicon.ico` in a browser that asks for it;
  - in an Add to Home Screen preview on an iPhone (`apple-icon.png`);
  - in a maskable-icon preview (the Chrome DevTools manifest pane).

  Both shelves and all five tiles must read at 16 px.

- [ ] Capture the sidebar lockup and the Open Graph card for `/`, an app and a source, in both schemes.
- [ ] Commit any fixes. Run `pnpm plan:status`.

---

# Phase D — five stores, and every page from the edge

### Task 13: Feather, LiveContainer and `altstore-classic` in `@altshelf/core`

**Files.** Modify `packages/core/src/deep-links.ts`; test `packages/core/__tests__/deep-links.test.ts`; create
`.changeset/five-clients.md`.

**Interfaces.** Produces
`CLIENTS = ['altstore-classic', 'altstore-pal', 'sidestore', 'feather', 'livecontainer'] as const`, `type Client`,
`addSourceLink(client: Client, feedUrl: string): string`, and `installLink(client: Client, ipaUrl: string): string`.

- [x] Failing tests in `deep-links.test.ts`. The existing `'altstore'` cases become `'altstore-classic'`, and:

```ts
const IPA = 'https://example.com/delta.ipa'
it.each([
  ['altstore-classic', 'altstore-classic://source?url=https%3A%2F%2Fapps.altstore.io%2Ffeed.json'],
  ['livecontainer', 'livecontainer://source?url=https%3A%2F%2Fapps.altstore.io%2Ffeed.json'],
  ['feather', 'feather://source/https://apps.altstore.io/feed.json']
] as const)('builds the %s source link', (client, expected) => expect(addSourceLink(client, FEED)).toBe(expected))
it('gives Feather the raw address, query and all', () =>
  expect(addSourceLink('feather', 'https://example.com/f.json?v=2')).toBe(
    'feather://source/https://example.com/f.json?v=2'
  ))
it('refuses Feather a feed that is not https', () =>
  expect(() => addSourceLink('feather', 'http://example.com/f.json')).toThrow(/https/i))
describe('installLink', () => {
  it.each([
    ['altstore-pal', 'altstore-pal://install?url=https%3A%2F%2Fexample.com%2Fdelta.ipa'],
    ['altstore-classic', 'altstore-classic://install?url=https%3A%2F%2Fexample.com%2Fdelta.ipa'],
    ['sidestore', 'sidestore://install?url=https%3A%2F%2Fexample.com%2Fdelta.ipa'],
    ['livecontainer', 'livecontainer://install?url=https%3A%2F%2Fexample.com%2Fdelta.ipa'],
    ['feather', 'feather://install/https://example.com/delta.ipa']
  ] as const)('builds the %s install link', (client, expected) => expect(installLink(client, IPA)).toBe(expected))
  it('refuses Feather an http address', () =>
    expect(() => installLink('feather', 'http://example.com/a.ipa')).toThrow(/https/i))
  it('refuses something that is not an absolute URL', () =>
    expect(() => installLink('sidestore', 'nope')).toThrow(/absolute/i))
})
```

- [x] Run `pnpm --filter @altshelf/core test __tests__/deep-links.test.ts` and see it fail on the unknown clients.
- [x] Implement in `deep-links.ts`.
  - Rewrite the doc comment to the spec's §7.2 table: Classic answers `altstore-classic://` from 2.2, because PAL also
    claims `altstore://`.
  - Feather's two forms take the raw `https` address after the path marker, because its `validatedScheme` reads the
    unencoded absolute string. Guard them with one `assertHttps`.
  - Every other client takes the address percent-encoded as `url`.
- [x] Run it and see it pass; the only other consumer is `apps/web/modules/storefront/install-actions.tsx`, which Task
      15 moves.
- [x] `.changeset/five-clients.md`: `'@altshelf/core': minor` (the package is 0.1.0, so a breaking rename is a minor).
      One paragraph: `altstore` is renamed `altstore-classic`, Feather and LiveContainer join, and `installLink` is new.
- [x] `pnpm check`. Commit `feat(core): Feather, LiveContainer and an unambiguous Classic in the deep links`. Then
      `pnpm plan:status`.

### Task 14: five stores in `@altshelf/constants`

**Files.** Modify `packages/constants/src/catalog.ts`, `packages/constants/src/stores.ts` and `CONTEXT.md` (§ Store);
test `packages/constants/__tests__/stores.test.ts`.

**Interfaces.**

- Consumes `Client` from Task 13.
- Produces:
  - `StoreId = 'pal' | 'classic' | 'sidestore' | 'feather' | 'livecontainer'`.
  - `STORE_IDS = ['pal', 'classic', 'sidestore', 'feather', 'livecontainer'] as const satisfies readonly StoreId[]`.
  - `clientFor(store: StoreId): Client`.
  - `getModeFor(store: StoreId): 'source' | 'install'`.
  - `canAddSource(store: StoreId, source: { hasPalApp: boolean }): boolean`.

- [x] Failing tests. `storesFor(['ipa'])` now equals `['classic', 'sidestore', 'feather', 'livecontainer']`; the "both
      kinds" case lists all five; and:

```ts
it('names the archive kind for Feather and LiveContainer', () => {
  expect(kindsFor('feather')).toEqual(['ipa'])
  expect(kindsFor('livecontainer')).toEqual(['ipa'])
})
it.each([
  ['pal', 'altstore-pal'],
  ['classic', 'altstore-classic'],
  ['sidestore', 'sidestore'],
  ['feather', 'feather'],
  ['livecontainer', 'livecontainer']
] as const)('installs %s with the %s client', (store, client) => expect(clientFor(store)).toBe(client))
it('adds the source for the AltStore family and SideStore, and sends the app itself to the other two', () => {
  expect(STORE_IDS.map(getModeFor)).toEqual(['source', 'source', 'source', 'install', 'install'])
})
it('keeps Feather away from a source holding one PAL app, and nobody else', () => {
  expect(canAddSource('feather', { hasPalApp: true })).toBe(false)
  expect(canAddSource('feather', { hasPalApp: false })).toBe(true)
  expect(canAddSource('livecontainer', { hasPalApp: true })).toBe(true)
})
```

- [x] Run `pnpm --filter @altshelf/constants test` and see it fail.
- [x] Implement. `KINDS_PER_STORE` gains `feather: ['ipa']` and `livecontainer: ['ipa']`, and the doc comment names the
      five clients. `CONTEXT.md` § Store gains Feather (signs with the reader's own certificate) and LiveContainer (runs
      apps inside itself), and defines "install mode" and "source mode".
- [x] Run it and see it pass; `pnpm typecheck` lists every `Record<StoreId, …>` that now misses two keys. Those are Task
      15's.
- [x] Commit `feat(constants): Feather and LiveContainer join the stores`. Then `pnpm plan:status`.

### Task 15: the web knows five stores

**Files.**

- Create `apps/web/modules/shell/store-options.ts`.
- Modify:
  - `apps/web/modules/shell/store-icons.ts`;
  - `apps/web/modules/hub/chrome.tsx` (lines 77–81);
  - `apps/web/modules/storefront/chrome.tsx` (its store rows);
  - `apps/web/modules/storefront/install-actions.tsx`;
  - `apps/web/lib/api/search-schema.ts` (line 15);
  - `apps/web/modules/hub/api-reference.tsx`, where it lists store values;
  - `packages/db/src/repository/catalog.ts` (`Carrier`, `carriers`);
  - `apps/web/data/types.ts` (`VersionView`, `toVersionView`);
  - the three pages that render `InstallActions`;
  - `apps/web/messages/en-GB.json` and `de.json`;
- Tests:
  - create `apps/web/__tests__/modules/shell/store-options.test.ts`;
  - modify `apps/web/__tests__/modules/storefront/install-actions.test.tsx`,
    `apps/web/__tests__/app/api/search.test.ts`, `apps/web/__tests__/app/api/v1.test.ts` and
    `packages/db/__tests__/repository/catalog.test.ts`.

**Interfaces.**

- Produces:
  - `storeOptions(words: Readonly<Record<StoreFilter, string>>): readonly StoreOption[]`, with
    `StoreOption { value: StoreFilter; label: string; icon: IconSvgElement }`.
  - `STORE_WORD_KEYS: Readonly<Record<StoreFilter, 'storeAll' | 'storePal' | 'storeClassic' | 'storeSidestore' | 'storeFeather' | 'storeLivecontainer'>>`,
    the `settings` namespace keys.
  - `Carrier.downloadUrl: string | null`.
  - `VersionView.downloadUrl?: string`.
- `InstallActions` gains the prop `downloadUrl?: string | undefined`.

- [x] Failing tests:
  - `storeOptions` returns six rows in `STORE_FILTERS` order, with Feather's icon `FeatherIcon` and LiveContainer's
    `ContainerIcon` (both in `@hugeicons/core-free-icons`).
  - `install-actions.test.tsx`:
    - under `store='classic'`, the link's `href` starts `altstore-classic://source?url=`;
    - under `store='livecontainer'` with `downloadUrl='https://example.com/a.ipa'`, the link's `href` is
      `livecontainer://install?url=https%3A%2F%2Fexample.com%2Fa.ipa`;
    - under `store='feather'` with an `http:` `downloadUrl`, nothing is rendered;
    - under `store='all'`, the sheet lists PAL, Classic, SideStore, Feather and LiveContainer, plus the copy row.
  - `search.test.ts`: `store=feather` parses, and `store=altstore` is a 400.
  - `catalog.test.ts`: `carriers()` returns each carrier's newest version's `download_url` as `downloadUrl`.
- [x] Run each package's tests and see them fail.
- [x] Implement:
  - `STORE_ICONS` gains `feather: FeatherIcon` and `livecontainer: ContainerIcon`, and its doc comment says why: a quill
    for the signer, a container for the app that runs others inside it.
  - Both chromes build their rows with `storeOptions`.
  - `InstallActions` drops `CLIENT_FOR` for `clientFor`:
    - with `getModeFor(store) === 'install'`, the link is `installLink(client, downloadUrl)`;
    - it renders nothing when `downloadUrl` is missing, or is not https for Feather. Phase H's not-for-your-store state
      replaces the nothing.
    - under "all" the sheet adds Feather and LiveContainer rows when `downloadUrl` is present.
  - `carriers()` joins the newest `versions` row per carrier.
  - The app pages pass the carrier's `downloadUrl`.
  - `search-schema.ts` uses `z.enum(STORE_IDS)`.
- [x] Messages, in `en-GB.json` with the German alongside in `de.json`:
  - `settings.storeFeather` "Feather" and `settings.storeLivecontainer` "LiveContainer";
  - `app.clientFeather` and `app.clientLivecontainer`;
  - `source.openInFeather` "Open in Feather" and `source.openInLivecontainer` "Open in LiveContainer";
  - the one-line descriptions the picker shows:
    - `settings.storeAllLine` "Shows every app, and asks which store each time you tap Get.";
    - `settings.storePalLine` "Adds the source to AltStore PAL, which installs from it.";
    - `settings.storeClassicLine` "Adds the source to AltStore Classic, which installs from it.";
    - `settings.storeSidestoreLine` "Adds the source to SideStore, which installs from it.";
    - `settings.storeFeatherLine` "Sends the app to Feather, which signs it with your own certificate.";
    - `settings.storeLivecontainerLine` "Sends the app to LiveContainer, which runs it inside itself, without app
      extensions.".
- [x] Run it and see it pass; `pnpm check`. Commit
      `feat(web): Feather and LiveContainer as stores, with links that install`. Then `pnpm plan:status`.

### Task 16: a source knows whether it holds a PAL app

**Files.**

- Modify:
  - `packages/db/src/repository/sources.ts` (the detail read);
  - `packages/constants/src/catalog.ts` (`SourceView`, or the source detail view it maps to);
  - `apps/web/data/types.ts` (`toSourceDetail`);
  - `apps/web/app/[locale]/(hub)/sources/[slug]/page.tsx` (both `InstallActions` sites, lines 119 and 160).
- Tests: `packages/db/__tests__/repository/sources.test.ts` and
  `apps/web/__tests__/modules/storefront/install-actions.test.tsx`.

**Interfaces.**

- Produces `SourceDetail.hasPalApp: boolean`: true when any of the source's `apps` rows has a non-null `marketplace_id`.
- `InstallActions` gains the prop `hasPalApp?: boolean`. Under Feather with `hasPalApp`, it renders nothing, and the
  "all" sheet leaves the Feather row out.

- [x] Failing tests:
  - the repository's source detail for a seeded source with one PAL app (`marketplace_id` set) reports
    `hasPalApp: true`, and one without reports `false`;
  - under `store='feather'` with `hasPalApp`, the source's Add renders nothing, and under `'livecontainer'` it renders
    `livecontainer://source?url=…`.
- [x] Run them and see them fail.
- [x] Implement with an `exists` subquery on `apps.marketplace_id`. Pass `hasPalApp` from the source page; the call goes
      through `canAddSource`.
- [x] Run them and see them pass. Commit `feat(web): Feather is never offered a source it would refuse`. Then
      `pnpm plan:status`.

### Task 16a: spike — where the proxy runs, and what the edge will cache

A throwaway branch, `spike/edge-cache`, deleted when the decision is written. Nothing from it is merged.

**Done on 2026-12-23** on one preview that Vercel built from the branch, with all the variants side by side, and not
with `vercel deploy`. ADR 0048 holds the numbers. The routing is config rewrites. The mechanism is A without
prerendering, and B only for the pages that read a query, because B alone renders a page once per page it is reached
from. The preview was left for Vercel to expire.

**Files.** The spike only; then `docs/adr/0048-every-page-from-the-edge.md` (its measurements and decision).

- [x] On the spike branch, give `/sources` the store from a path segment (`all` and `pal`) and deploy two previews with
      `vercel deploy`:
  - **(A) prerendered:** `generateStaticParams` over the two stores, the page static.
  - **(B) rendered once and cached:** the page dynamic, with `Vercel-CDN-Cache-Control: max-age=31536000` set on its
    response through `next.config.ts` `headers()`.
- [x] On each preview, run the probe from the redesign spec §7.10 (curl twice per URL, with and without
      `altshelf-store=pal`). Record:
  - `x-vercel-cache` on the second request;
  - whether `x-vercel-id` shows a function hop (`fra1::iad1`) on a hit;
  - whether the `pal` and `all` responses differ, which proves the cache is keyed on the rewritten path and never serves
    one store's page to another;
  - the time to first byte.
- [x] Repeat both with `proxy.ts` replaced by `next.config.ts` rewrites with
      `has: [{ type: 'cookie', key: 'altshelf-store', value: 'pal' }]`, plus a `redirects` entry with `has` on
      `accept-language` and `missing` on the `NEXT_LOCALE` cookie for the `de` redirect.
- [ ] Deploy a third preview, then confirm that the first preview's cached URL misses on the new one: a deployment
      purges the cache. **Owed: never measured.** It takes two production deployments that both carry this. After the
      first, ask for `/about`, `/sources` and `/api/v1/sources` until each is a `HIT`. After the second, the first
      answer from each must be a `MISS`. Until then nothing shows that a deployment ends the year these are kept for.
- [x] Decide by the numbers, in ADR 0048:
  - **Mechanism.** B if a dynamic page with `Vercel-CDN-Cache-Control` hits and stays per store, because it caches every
    address including its query and adds nothing to the build. Otherwise A.
  - **Routing.** Keep the proxy if a hit carries no function hop and the proxy adds under 10 ms. Otherwise use the
    config rewrites.
- [ ] Delete the branch and the previews (`vercel rm`). **Owed: the spike's preview still exists**, and its commit stays
      in this branch's history until the milestone is squashed. Deleting it is the maintainer's.
- [x] Commit the ADR: `docs: ADR 0048, every page from the edge`. Then run `pnpm plan:status`.

### Task 16b: the store in the path (milestone 4d's Task 16)

**Files.**

- Move: `apps/web/app/[locale]/(hub)/**` to `apps/web/app/[locale]/[store]/(hub)/**`, a segment the reader never sees.
- Modify:
  - `apps/web/data/store.ts`, which reads `params.store` and parses it with `storeOf`;
  - every `PageProps` and `generateMetadata` site that reads the store
    (`grep -rn "currentStore\|cookies()" apps/web/app apps/web/modules`);
  - `apps/web/proxy.ts`, or `apps/web/next.config.ts` `rewrites`, as ADR 0048 chose;
  - `apps/web/hooks/use-store.ts`.
- Test:
  - `apps/web/__tests__/proxy.test.ts` (or `__tests__/next-config.test.ts`);
  - `apps/web/__tests__/conventions/no-request-reads.test.ts` (new);
  - `apps/web/__e2e-tests__/preferences.spec.ts`.

**Interfaces.**

- `data/store.ts` is gone: a page calls `storeOf` from `modules/shell/store-cookie.ts` on its own segment. The rewrites
  are in `lib/store-routes.ts`, and the proxy keeps the language alone.
- Produces: the internal path `/<locale>/<store>/…`, where `store` is one of `STORE_FILTERS`, and
  `storeOf(value: string | undefined): StoreFilter`, which falls back to `'all'`.

- [x] Failing tests:
  - Routing: with no cookie, `/apps` resolves to `/en-GB/all/apps`; `altshelf-store=pal` resolves to `/en-GB/pal/apps`;
    an unknown value resolves to `all`; `/de/apps` with `feather` resolves to `/de/feather/apps`. The address the reader
    sees never carries the store.
  - `no-request-reads.test.ts`, `'no page under [store] reads cookies() or headers()'`, by scanning the source.
  - E2E, `'a store switch reaches the next page'`: choose Feather, then follow a link to a category. The list is
    Feather's, so the client router cache was cleared by `router.refresh()`.
- [ ] Run them; they fail. Not seen: tests ran only on GitHub, with the code already there.
- [x] Move the tree. `currentStore()` becomes `storeOf((await params).store)`. Write the rewrite as ADR 0048 chose.
- [x] Run them and see them pass, then `pnpm e2e`. Commit:
      `feat(web): the store is a hidden part of the path, so a page depends on its address alone`. Then run
      `pnpm plan:status`.

### Task 16c: every page cached at the edge until the next deployment

**Files.**

- Modify: `apps/web/next.config.ts` (`headers()`), and, under mechanism A, the `[store]` page modules
  (`generateStaticParams`, `dynamicParams = true`, `revalidate = false`).
- Test:
  - `apps/web/__tests__/conventions/edge-cache.test.ts` (new);
  - `apps/web/__e2e-tests__/cache.spec.ts` (new).

- [x] Failing tests:
  - `edge-cache.test.ts`, `'every page under [store] is cached until the next deployment'`.
    - Under B: `headers()` gives `/:locale/:store/:path*` `Vercel-CDN-Cache-Control: max-age=31536000` and the browser
      `Cache-Control: public, max-age=0, must-revalidate`.
    - Under A: every front page module (`/`, `/apps`, `/categories/[category]`, `/sources`, `/news`, and later `/games`,
      `/guide`, `/status`, `/search`) exports `generateStaticParams` over `routing.locales × STORE_FILTERS`, and every
      leaf exports `dynamicParams = true` and `revalidate = false`.
  - `cache.spec.ts`, against `next build && next start`: `/sources` and `/apps/com.rileytestut.Delta` answer with the
    cache header above, and never with `private` or `no-store`.
- [ ] Run them; they fail. Not seen: tests ran only on GitHub, with the code already there.
- [x] As built, by ADR 0048: a page its path describes exports `dynamic = 'error'`, and no page exports
      `generateStaticParams`, because `static-params.test.ts` forbids it and the build must not grow. The pages that
      read a query export `dynamic = 'force-dynamic'` and get mechanism B's headers. A page of Today says a date where
      it said "two hours ago".
- [x] Implement the chosen mechanism. Under A, the pages that read `searchParams` (`/apps?q=`, `/apps?sort=`,
      `/categories/[category]?sort=`, `/sources?trust=&page=`) stay rendered per request; ADR 0048 lists them.
- [x] Run them and see them pass (run 51415646149 for the unit tests, 51415645752 for the end-to-end ones, at e9a460b).
- [ ] Still owed: the times on one connection, which `vercel curl` cannot make, and the same address on the next
      deployment as a `MISS`. ADR 0048 has the times on separate connections.
- [ ] Deploy a preview. Run the probe: the second request for each review URL is `x-vercel-cache: HIT`, and its time to
      first byte is within 50 ms of `/robots.txt` on the same connection.
- [x] Commit: `perf(web): every page is cached at the edge until the next deployment`. Then run `pnpm plan:status`.

### Task 16d: the API and the Open Graph images, cached the same way

**Files.**

- Modify: `apps/web/app/api/v1/**/route.ts`, every `opengraph-image.tsx`, and `apps/web/app/api/qr/route.ts` once Task
  42 creates it.
- Test: `apps/web/__tests__/app/api/cache-headers.test.ts` (new).

- [x] Failing test, `'every public API response and Open Graph image is cacheable until the next deployment'`: each
      handler's response carries `Cache-Control: public, s-maxage=31536000, stale-while-revalidate=86400`. Search
      answers are included, keyed by their full address. `api/health` stays `no-store`.
- [ ] Run it; it fails. Not seen: tests ran only on GitHub, with the code already there.
- [x] Left for Task 42: `api/qr/route.ts` does not exist yet. `cache-headers.test.ts` lists every handler in the tree,
      so it fails until the new one is added there.
- [x] One helper, `apps/web/lib/cache-headers.ts`: `CACHED_UNTIL_DEPLOY` and `withCache(response)`. Use it in each
      handler.
- [x] Run it and see it pass. Commit: `perf(web): the API and the share images are cached at the edge`. Then run
      `pnpm plan:status`.

### Task 16e: links prefetch on intent, not on sight

**Files.**

- Create: `apps/web/components/storefront/intent-link.tsx`.
- Modify: `Lockup` and `EditorialCard` once Tasks 31 and 32 create them, plus today's `app-row.tsx`, `feature-card.tsx`,
  `hero-card.tsx`, `source-card.tsx` and `category-tile.tsx`.
- Test:
  - `apps/web/__tests__/components/storefront/intent-link.test.tsx`;
  - `apps/web/__e2e-tests__/cache.spec.ts`.

**Interfaces.**

- Produces: `IntentLink(props: ComponentProps<typeof Link>)`. It is `Link` with `prefetch={false}`, and it calls
  `router.prefetch(href)` on `pointerenter`, `focus` and `touchstart`.

- [x] Failing tests:
  - `intent-link.test.tsx`:
    - `'does not prefetch when it scrolls into view'`;
    - `'prefetches once on pointer enter, focus or touch start'` (`router.prefetch` called once for three events).
  - `cache.spec.ts`, `'one Today visit makes at most eight page requests besides the document'`. Count the RSC requests
    after load and two scrolls, without hovering. The tab bar's own links may still prefetch.
- [ ] Run them; they fail. Not seen: tests ran only on GitHub, with the code already there.
- [x] Implement `IntentLink`. Every list and card link uses it; the tab bar and the sidebar keep `Link`.
- [x] As built: the sidebar's own destinations keep `Link`, but its Categories group and a source's sections use
      `IntentLink`, because eight categories alone would spend the visit's eight requests. A link with a `locale` keeps
      `Link`. `Lockup` and `EditorialCard` do not exist yet: Tasks 31 and 32 use `IntentLink` when they create them.
- [ ] See `intent-link.test.tsx` pass. `cache.spec.ts` passed at e9a460b in both browsers. The unit test's on-sight case
      failed there because it watched the wrong thing, and its correction has not run.
- [x] Commit: `perf(web): links prefetch on intent, so a visit costs one render, not     seventy`. Then run
      `pnpm plan:status`.

### Task 16f: production is built in GitHub Actions and deployed prebuilt

**Done on 2026-12-23** in another way than below (amendment 32): an OIDC policy in place of the token, and one
`deploy.yml` that the index run calls. The steps are kept as they were written.

**Files.**

- Modify:
  - `.github/workflows/index.yml`: the deploy hook step becomes `vercel pull`, `vercel build --prod` and
    `vercel deploy --prebuilt --prod`;
  - a new `.github/workflows/deploy.yml`, which runs the same steps on a push to `main`;
  - `vercel.json`: `"git": { "deploymentEnabled": { "main": false } }`, and an `ignoreCommand` that skips a preview when
    nothing under `apps/` or `packages/` changed.
- Test: `apps/web/__tests__/conventions/workflows.test.ts`.

- [x] Failing test:
  - `index.yml` and `deploy.yml` end in `vercel deploy --prebuilt --prod` with `VERCEL_TOKEN`, `VERCEL_ORG_ID` and
    `VERCEL_PROJECT_ID` from secrets.
  - Neither calls `VERCEL_DEPLOY_HOOK`.
  - `vercel.json` disables Git deployments of `main` and has the `ignoreCommand`.
- [x] Run it; it fails. (Not seen: the workflow tests were written first and first run with the workflow in place.)
- [x] Create the token and the secrets.
  - `vercel tokens add altshelf-actions-deploy`; the maintainer has delegated this to the agent through the Vercel CLI.
  - `gh secret set VERCEL_TOKEN`, then `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` from `.vercel/project.json` after
    `vercel link`.
  - Never print the token. Record its name, creation date and the three secret names in ADR 0048, and name them in a
    comment at the head of both workflows.
- [x] Edit the workflows and `vercel.json`. Push over SSH, because the `gh` token has no `workflow` scope.
- [ ] (Ticked by mistake, reopened 2026-12-23. `deploy.yml` has run on a push; the scheduled index run that calls it is
      first due on 2026-12-24.) Run `index.yml` by hand, with `deploy` ticked. It deploys production prebuilt, and the
      deployment's build log shows no build step. The next day, `vercel usage --from <yesterday>` shows no new Build CPU
      Minutes for production.
- [x] Commit: `ci: production is built in Actions and deployed prebuilt; previews skip docs-only pushes`. Then run
      `pnpm plan:status`.

### Task 17: Phase D gate

**Files.** Modify `apps/web/__e2e-tests__/preferences.spec.ts` and `apps/web/__e2e-tests__/support/msw-preload.ts` (add
one PAL-only app to the fixture feed if none exists).

- [ ] E2E, Chromium and WebKit:
  - choosing Feather in the sidebar's store menu writes `altshelf-store=feather`;
  - the PAL-only fixture app leaves the browse results;
  - an `.ipa` app's Get has an `href` starting `feather://install/https://`;
  - choosing LiveContainer gives `livecontainer://install?url=`.
- [ ] `pnpm check`, `pnpm test`, `pnpm e2e`. Capture the store menu at the three review sizes in both schemes.
- [ ] On the production deployment after the merge, run the probe. Every review URL, its API reads and its share image
      hit on the second request. One Today visit makes at most nine requests to pages. Record both in the redesign spec
      §7.10, and record `vercel usage` for the seven days before and after in §7.10's history.
- [ ] Commit `test(web): the store switch, carried through to the install link for five stores`. Then
      `pnpm plan:status`.

---

# Phase E — a category and labels for every app

### Task 18: category overrides in the registry, synced into the snapshot

**Files.**

- Create:
  - `packages/registry/registry/categories.json` (`{}`);
  - `packages/registry/src/category-overrides-schema.ts`;
  - `packages/registry/src/category-overrides.ts`;
  - `packages/db/src/schema/category-overrides.ts`;
  - `packages/db/src/write/category-overrides.ts`.
- Modify:
  - `packages/registry/package.json` (exports);
  - `packages/registry/src/lint.ts`;
  - `packages/registry/scripts/write-json-schema.ts`;
  - `packages/db/src/snapshot/create.ts` (DDL);
  - `packages/indexer/scripts/run.ts` and `packages/indexer/scripts/sync-registry.ts`;
  - `docs/patterns/registry.md` (a paragraph on overrides).
- Tests:
  - `packages/registry/__tests__/category-overrides.test.ts`;
  - `packages/registry/__tests__/lint.test.ts`;
  - `packages/db/__tests__/write/category-overrides.test.ts`;
  - `packages/db/__tests__/schema/shape.test.ts`.

**Interfaces.**

- Produces:
  - `categoryOverridesSchema`, a zod record from a bundle ID to `z.enum(CATEGORIES)`;
  - `CATEGORY_OVERRIDES: Readonly<Record<string, Category>>`;
  - the table `category_overrides` (`bundle_id` text primary key, `category` text not null);
  - `syncCategoryOverrides(db: Db, overrides: Readonly<Record<string, Category>>): Promise<string[]>`, which returns the
    bundle IDs whose override was added, changed or removed.

- [x] Failing tests:
  - the schema accepts `{ "com.example.app": "games" }`, and refuses `"emulators"` and an empty key;
  - the lint reports a new rule `unsorted-overrides` when the keys are not in code-point order;
  - `syncCategoryOverrides` replaces the table whole and returns `['com.a', 'com.b']` when `com.a` is added and `com.b`
    removed;
  - `shape.test.ts` sees the new table in both the Drizzle schema and the DDL.
- [x] Run them and see them fail. (Not seen: tests and code reached CI together. They passed there on 531b70b.)
- [x] Implement:
  - `category-overrides.ts` imports the JSON, as `declined-list.ts` does, and validates it on import.
  - `write-json-schema.ts` also writes the overrides' schema beside the entries'.
  - Both indexer scripts call `syncCategoryOverrides` after `syncRegistry` and hand the changed IDs to `indexAll` as
    `alsoRecompute` (Task 20).
- [x] Run them and see them pass. Commit `feat(registry): reviewed category overrides, synced into the snapshot`. Then
      `pnpm plan:status`.

### Task 19: the App Store's own genre, looked up in the indexer

**Files.**

- Create:
  - `packages/db/src/schema/app-store-facts.ts`;
  - `packages/db/src/write/app-store-facts.ts`;
  - `packages/indexer/src/app-store.ts`.
- Modify:
  - `packages/db/src/snapshot/create.ts`;
  - `packages/db/package.json` (exports);
  - `packages/indexer/src/run.ts` (`IndexDeps`, before the recompute);
  - `packages/indexer/scripts/run.ts`.
- Tests:
  - `packages/db/__tests__/write/app-store-facts.test.ts`;
  - `packages/indexer/__tests__/app-store.test.ts` (MSW);
  - `packages/indexer/__tests__/run.test.ts`.

**Interfaces.**

- Produces:
  - `interface AppStoreFacts { genre: string; artist: string }`;
  - the table `app_store_facts` (`bundle_id` text primary key, `genre` text, `artist` text, `checked_at` integer not
    null); a lookup that found nothing stores a null genre, so the app is not asked about again for seven days;
  - `staleAppStoreFacts(db: Db, bundleIds: readonly string[], now: Date): Promise<string[]>`, which returns the IDs
    never checked or checked more than 7 days ago;
  - `saveAppStoreFacts(db: Db, asked: readonly string[], found: ReadonlyMap<string, AppStoreFacts>, checkedAt: Date): Promise<string[]>`,
    which returns the IDs whose genre changed;
  - `lookupAppStore(bundleIds: readonly string[], options: { fetch: typeof fetch; pauseMs?: number }): Promise<Map<string, AppStoreFacts>>`;
  - `IndexDeps.lookupAppStore?: (bundleIds: readonly string[]) => Promise<ReadonlyMap<string, AppStoreFacts>>` and
    `IndexDeps.alsoRecompute?: readonly string[]`.

- [x] Failing MSW tests in `app-store.test.ts`:

```ts
it('asks in batches of a hundred', async () => {
  const seen: string[][] = []
  server.use(
    http.get('https://itunes.apple.com/lookup', ({ request }) => {
      seen.push(new URL(request.url).searchParams.get('bundleId')!.split(','))
      return HttpResponse.json({ resultCount: 0, results: [] })
    })
  )
  await lookupAppStore(
    Array.from({ length: 250 }, (_, i) => `com.example.a${i}`),
    { fetch, pauseMs: 0 }
  )
  expect(seen.map((batch) => batch.length)).toEqual([100, 100, 50])
})
it('reads the genre and the artist of what it asked about', async () => {
  // fixture: results for com.google.ios.youtube (primaryGenreName "Photo & Video", artistName "Google") and
  // com.spotify.client ("Music", "Spotify"), plus one bundle id nobody asked about
  expect(await lookupAppStore(['com.google.ios.youtube', 'com.spotify.client'], { fetch, pauseMs: 0 })).toEqual(
    new Map([
      ['com.google.ios.youtube', { genre: 'Photo & Video', artist: 'Google' }],
      ['com.spotify.client', { genre: 'Music', artist: 'Spotify' }]
    ])
  )
})
it('gives up on a failing batch without throwing', async () => {
  /* 500 → empty map */
})
```

The request is `https://itunes.apple.com/lookup?bundleId=<comma list>&entity=software&country=us`.

- [x] Further failing tests:
  - `app-store-facts.test.ts`: a row checked 8 days ago is stale, and one checked 6 days ago is not; saving a null genre
    for an ID that was not found; `saveAppStoreFacts` returns only changed genres.
  - `run.test.ts`: with `lookupAppStore` injected, a run asks about every stale bundle ID once, and the changed ones
    join the recompute set.
- [x] Run them and see them fail. (Not seen: tests and code reached CI together. They passed there on 531b70b.)
- [x] Implement:
  - The lookup runs one request at a time, `pauseMs` (default 1,000) apart, with the fetcher's `TIMEOUT_MS` as its
    timeout. Only the asked IDs are kept.
  - `indexAll` runs before `recomputeCatalog`: `staleAppStoreFacts` over `apps.bundleIds`, then `lookupAppStore`, then
    `saveAppStoreFacts`, and the recompute set gains the changed IDs and `alsoRecompute`.
  - `scripts/run.ts` injects `(ids) => lookupAppStore(ids, { fetch })`.
  - This is the only third-party request outside the feed fetcher. Record that in `packages/indexer/AGENTS.md`.
- [x] Run them and see them pass. Commit `feat(indexer): ask the App Store for each app's genre, weekly`. Then
      `pnpm plan:status`.

### Task 20: a category decided for every app

**Files.**

- Create `packages/db/src/write/decide-category.ts`.
- Modify:
  - `packages/db/src/write/recompute-catalog.ts`;
  - `packages/db/src/schema/catalog.ts` (`categoryFrom`);
  - `packages/db/src/snapshot/create.ts`;
  - `CONTEXT.md` (§ Category: the decided category beside the declared one).
- Tests: `packages/db/__tests__/write/decide-category.test.ts` and
  `packages/db/__tests__/write/recompute-catalog.test.ts`.

**Interfaces.** Produces:

- `decideCategory(input: CategoryInput): CategoryDecision`, with
  `CategoryInput { override?: Category; declared: Category; othersDeclared: readonly Category[]; appStoreGenre?: string; name: string; subtitle?: string }`
  and
  `CategoryDecision { category: Category; from: 'override' | 'feed' | 'other-source' | 'app-store' | 'keywords' | 'none' }`.
- `GENRE_TO_CATEGORY: Readonly<Record<string, Category>>` and
  `KEYWORD_RULES: readonly { pattern: RegExp; category: Category }[]`.
- `catalog.category_from` (text, not null), alongside the existing `catalog.category`.

- [x] Failing tests, with real apps:

```ts
const none = { declared: 'other', othersDeclared: [] } as const
it('lets a reviewed override win over everything', () =>
  expect(decideCategory({ ...none, override: 'utilities', declared: 'games', name: 'Delta' })).toEqual({
    category: 'utilities',
    from: 'override'
  }))
it('keeps what the feed declared', () =>
  expect(decideCategory({ ...none, declared: 'games', appStoreGenre: 'Entertainment', name: 'Delta' })).toEqual({
    category: 'games',
    from: 'feed'
  }))
it('borrows the most common category another source declared, ties in CATEGORIES order', () => {
  expect(decideCategory({ ...none, othersDeclared: ['other', 'utilities'], name: 'x' })).toEqual({
    category: 'utilities',
    from: 'other-source'
  })
  expect(decideCategory({ ...none, othersDeclared: ['utilities', 'games'], name: 'x' }).category).toBe('games')
})
it('maps YouTube’s App Store genre', () =>
  expect(decideCategory({ ...none, appStoreGenre: 'Photo & Video', name: 'YouTube' })).toEqual({
    category: 'photo-video',
    from: 'app-store'
  }))
it('maps Spotify’s App Store genre', () =>
  expect(decideCategory({ ...none, appStoreGenre: 'Music', name: 'Spotify' })).toEqual({
    category: 'entertainment',
    from: 'app-store'
  }))
it('reads the name and subtitle when nobody else knows', () =>
  expect(decideCategory({ ...none, name: 'PPSSPP', subtitle: 'PSP emulator' })).toEqual({
    category: 'games',
    from: 'keywords'
  }))
it('says other, honestly, when nothing matches', () =>
  expect(decideCategory({ ...none, name: 'Foo' })).toEqual({ category: 'other', from: 'none' }))
it('maps every App Store genre to a documented category that is not other', () => {
  for (const category of Object.values(GENRE_TO_CATEGORY)) {
    expect(CATEGORIES).toContain(category)
    expect(category).not.toBe('other')
  }
})
```

- [x] `recompute-catalog.test.ts` adds:
  - `com.google.ios.youtube`, declared `other` by its only carrier with an `app_store_facts` row of "Photo & Video",
    gets `category: 'photo-video', categoryFrom: 'app-store'`;
  - a `category_overrides` row beats a feed's `games`.
- [x] Run them and see them fail. (Not seen: tests and code reached CI together. They passed there on 531b70b.)
- [x] Implement `GENRE_TO_CATEGORY`:
  - Games → games;
  - Photo & Video, Graphics & Design → photo-video;
  - Social Networking → social;
  - Entertainment, Music, Books, Magazines & Newspapers, News, Sports → entertainment;
  - Developer Tools → developer;
  - Utilities, Productivity, Business, Finance, Reference, Navigation, Weather, Education → utilities;
  - Lifestyle, Health & Fitness, Food & Drink, Travel, Shopping, Medical → lifestyle. An unknown genre falls through to
    the keywords.
- [x] `KEYWORD_RULES`, first match wins, matched case-insensitively against the name and subtitle:
  - `emulat|\bnes\b|\bsnes\b|game ?boy|\bgba\b|\bn64\b|\bpsp\b|playstation|nintendo|retroarch` → games;
  - `\b(terminal|ssh|shell|jit|debugger|compiler|ide|python|git)\b` → developer;
  - `\b(youtube|music|video player|anime|manga|movies|podcast|radio)\b` → entertainment;
  - `\b(discord|twitter|reddit|telegram|whatsapp|tiktok|instagram|messenger)\b` → social;
  - `\b(camera|photo|wallpaper)\b` → photo-video;
  - `\b(vpn|file manager|keyboard|signer|sideload)\b` → utilities.
- [x] `recomputeCatalog` reads `category_overrides` and `app_store_facts` for its batch, feeds `decideCategory`, with
      `othersDeclared` taken from the group's other carriers, and writes both columns. `EXCLUDED` gains `categoryFrom`.
- [x] Run them and see them pass. Commit `feat(db): every catalogue app gets a decided category`. Then
      `pnpm plan:status`.

### Task 21: the feed's own `nsfw` and `patreon`, kept

**Files.**

- Modify:
  - `packages/core/src/schema.ts` (`sourceSchema.nsfw`, `appSchema.patreon`);
  - `packages/core/src/parse.ts` (`SOURCE_KEYS`, the source builder);
  - `packages/core/src/normalize-app.ts` (its key set, `patreon`);
  - `packages/core/src/validate.ts`, if it walks source keys;
  - `packages/db/src/schema/sources.ts` (`feedNsfw`);
  - `packages/db/src/snapshot/create.ts`;
  - `packages/db/src/write/upsert-source.ts` (lines 111 and 150);
  - the corpus expectations, through `packages/core/scripts/refresh-corpus-expectations.ts`.
- Create `.changeset/feed-nsfw-and-patreon.md`.
- Tests: `packages/core/__tests__/parse.test.ts`, `packages/core/__tests__/normalize-app.test.ts`,
  `packages/core/__tests__/corpus.test.ts` and `packages/db/__tests__/write/upsert-source.test.ts`.

**Interfaces.** Produces:

- `Source.nsfw?: boolean`;
- `App.patreon?: { pledge?: number; currency?: string; benefit?: string }`;
- `sources.feed_nsfw` (integer boolean, default 0);
- `apps.patreon`, which now stores `{ url?, terms? }`: the campaign's link, and the `patreon` object as the feed gave
  it, kept apart so that an empty one survives beside a link.

- [x] Read AltStore's documented app-level `patreon` object (faq.altstore.io, "Make a Source") and the corpus bodies
      that carry it. Record the field names it actually uses in the test's comment before writing the schema.
- [x] Failing tests:
  - a source with `"nsfw": true` parses with `nsfw: true` and no `unknown-key` warning;
  - an app with a `patreon` object parses with that object, and `patreonURL` is still kept;
  - `upsertSource` writes `feed_nsfw = 1`.
- [x] Run them and see them fail. (Not seen: tests and code reached CI together. They passed there on 531b70b.)
- [x] Implement. Refresh the corpus expectations (`node packages/core/scripts/refresh-corpus-expectations.ts`); the only
      changes may be removed `unknown-key` warnings for those two keys. Check that in the diff.
- [x] Changeset `'@altshelf/core': minor`: the source-level `nsfw` and the app-level `patreon` are read.
- [x] Run them and see them pass. Commit `feat(core): keep the feed's own nsfw claim and Patreon terms`. Then
      `pnpm plan:status`.

### Task 22: labels for every app

**Files.**

- Create `packages/constants/src/labels.ts`.
- Modify:
  - `packages/constants/package.json` (exports `./labels`);
  - `packages/constants/src/catalog.ts` (`AppView.labels`);
  - `packages/db/src/schema/catalog.ts` (`labels`);
  - `packages/db/src/snapshot/create.ts`;
  - `packages/db/src/write/recompute-catalog.ts`;
  - `apps/web/data/types.ts`;
  - `apps/web/data/db/hub.ts` (lines 80 and 220);
  - `apps/web/data/db/app.ts` (line 28);
  - `apps/web/messages/en-GB.json` and `de.json`;
  - `CONTEXT.md` (§ Label, beside § Flag).
- Tests:
  - `packages/constants/__tests__/labels.test.ts`;
  - `packages/db/__tests__/write/recompute-catalog.test.ts`;
  - `apps/web/__tests__/data/db/hub.test.ts` (or the file that tests `hub.ts`'s mapping; find it).

**Interfaces.**

- Produces:
  - `Label = 'mature' | 'tweaked' | 'jailbreak' | 'beta' | 'pal-only' | 'patreon'`, and `LABELS` in that order;
  - `labelsOf(input: { flags: readonly Flag[]; feedNsfw: boolean; beta: boolean; kinds: readonly Kind[]; patreon: boolean }): Label[]`;
  - `catalog.labels` (a JSON array);
  - `AppView.labels: readonly Label[]`.
- `AppView.sensitive` becomes `labels.includes('mature')`.

- [x] Failing tests:

```ts
const quiet = { flags: [], feedNsfw: false, beta: false, kinds: ['ipa'], patreon: false } as const
it('turns flags into labels', () =>
  expect(labelsOf({ ...quiet, flags: ['tweaked', 'jailbreak'] })).toEqual(['tweaked', 'jailbreak']))
it('is mature once, whoever said so', () => {
  expect(labelsOf({ ...quiet, feedNsfw: true })).toEqual(['mature'])
  expect(labelsOf({ ...quiet, flags: ['nsfw'], feedNsfw: true })).toEqual(['mature'])
})
it('says PAL only when PAL is the only kind', () => {
  expect(labelsOf({ ...quiet, kinds: ['pal'] })).toEqual(['pal-only'])
  expect(labelsOf({ ...quiet, kinds: ['pal', 'ipa'] })).toEqual([])
})
it('orders labels as LABELS does', () =>
  expect(
    labelsOf({ flags: ['jailbreak', 'nsfw'], feedNsfw: false, beta: true, kinds: ['pal'], patreon: true })
  ).toEqual(['mature', 'jailbreak', 'beta', 'pal-only', 'patreon']))
```

- [x] More failing tests:
  - the recompute writes the canonical copy's labels, never the union of the carriers' (decision 22): its source's
    `feed_nsfw` makes the app `mature`, and `beta`, `pal-only` and `patreon` come from its listing;
  - the web mapping sets `sensitive` for `mature` only. A `tweaked`-only app is not blurred, by the maintainer's rule of
    2026-10-19 that only mature content blurs.
- [x] Run them and see them fail. Not seen to fail: this was built while tests could run only on GitHub.
- [x] Implement. A source storefront's listings compute `labelsOf` from their own source's flags and `feed_nsfw`.
- [x] Messages `labels.mature` "Mature", `labels.tweaked` "Tweaked build", `labels.jailbreak` "Needs a jailbreak",
      `labels.beta` "Beta", `labels.palOnly` "AltStore PAL only" and `labels.patreon` "Patreon", with the German
      alongside. Showing them is Phase G's (`Lockup`'s `labelWords`).
- [x] Run them and see them pass. Commit `feat(constants): one label vocabulary, decided per app at index time`. Then
      `pnpm plan:status`.

### Task 23: flag suggestions, never applied

**Files.**

- Create `packages/indexer/src/flag-suggestions.ts` and `packages/indexer/src/flag-issue.ts`.
- Modify `packages/db/src/repository/sources.ts` (`forFlagReview`), `packages/indexer/scripts/health.ts` and
  `docs/patterns/registry.md`.
- Tests: `packages/indexer/__tests__/flag-suggestions.test.ts`, `packages/indexer/__tests__/flag-issue.test.ts` and
  `packages/db/__tests__/repository/sources.test.ts`.

**Interfaces.** Produces:

- `sources.forFlagReview(db: Db): Promise<FlagReviewSource[]>`, with
  `FlagReviewSource { slug: string; trust: Trust; flags: readonly Flag[]; feedNsfw: boolean; apps: readonly { bundleId: string; developer: string | null }[] }`;
- `suggestFlags(input: { sources: readonly FlagReviewSource[]; appStoreFacts: ReadonlyMap<string, AppStoreFacts> }): FlagSuggestion[]`,
  with `FlagSuggestion { slug: string; flag: Flag; evidence: string }`;
- `FLAG_ISSUE_TITLE = 'Flags to review'`, `flagIssueBody(suggestions, now)` and
  `syncFlagIssue(client, suggestions, now)`.

- [x] Failing tests:
  - A feed declaring `nsfw` without the registry's `nsfw` gives
    `{ flag: 'nsfw', evidence: 'the feed declares nsfw: true' }`.
  - An unflagged, unverified source carrying three App Store bundle IDs whose feed developer differs from the App Store
    artist gives `{ flag: 'tweaked' }`. Developer names are compared trimmed and case-insensitively. The evidence names
    the count and the first bundle ID, for example "3 App Store apps published here by someone other than their
    developer, such as com.google.ios.youtube".
  - Two such apps suggest nothing.
  - An official or developer source suggests nothing.
  - A source already flagged `tweaked` gets no `tweaked` suggestion.
  - `syncFlagIssue` closes the issue when the list is empty.
  - The body escapes publisher text with `escapeMarkdown`.
- [x] Run them and see them fail. Not seen to fail: this was built while tests could run only on GitHub.
- [x] Implement, mirroring `health-issue.ts` (a fixed title, the body regenerated whole, a `flags` label).
      `health.ts --issue` syncs both issues. Nothing writes to the registry: a reviewer opens the pull request (ADR
      0001).
- [x] Run them and see them pass. Commit `feat(indexer): propose flags from evidence, in an issue a reviewer reads`.
      Then `pnpm plan:status`.

### Task 24: Phase E gate

- [ ] `pnpm check`, `pnpm test`.
- [x] Run `pnpm indexer:run` once against a copy of the published snapshot (network on, so the App Store is asked). Then
      record, under this task, the share of the catalogue still `other` and the count by `category_from`:
      `select category_from, count(*) from catalog group by 1`. The 2026-10-18 baseline is 3,359 of 3,711 `other`.
  - 2026-12-23, on a copy of the September snapshot: 807 of 3,545 apps are still `other` (22.8 %, from 91 %). By
    `category_from`: `app-store` 1,862, `none` 807, `feed` 676, `other-source` 110, `keywords` 90. The App Store
    answered for all 3,545 apps. 174 of 285 sources answered; 97 were already failing in September.
- [x] `pnpm indexer:health` prints the flag suggestions. Record how many, and read five by hand for false positives;
      tune the threshold of three if most are wrong.
  - 15 suggestions. Four of seven read by hand were wrong: a developer's own source, under a slightly different name.
    The names are compared more loosely since; the threshold stays at three.
- [ ] Capture Apps and two category pages at the three review sizes in both schemes; the category shelves are no longer
      near-empty.
- [ ] Commit `docs: phase E measured — categories decided and flags suggested`. Then `pnpm plan:status`.

---

# Phase F — the chrome

### Task 25: `tab-bar` is the iOS 26 floating tab bar

**Files.**

- Create: `apps/web/components/storefront/tab-bar.tsx`, `apps/web/stories/storefront/tab-bar.stories.tsx`.
- Test: `apps/web/__tests__/components/storefront/tab-bar.test.tsx`.

**Interfaces.**

- Consumes: `material-glass` (Task 3); the `Icon` wrapper in `packages/ui/src/components/icon.tsx`
  (`icon: IconSvgElement`).
- Produces:
  - `TabBar(props: TabBarProps)`, with
    `TabBarProps { placement: 'bottom' | 'top'; tabs: readonly TabItem[]; search: TabLink; sidebarToggle?: React.ReactNode; label: string; className?: string }`.
  - `TabItem { href: string; label: string; icon: IconSvgElement; current: boolean }`.
  - `TabLink { href: string; label: string; current: boolean }`.

- [x] Amendment 38 holds here: a failing test computes this bar's words and glyphs over pure black and pure white, in
      both schemes.
- [x] Failing tests in `tab-bar.test.tsx`:
  - `'is one navigation landmark named by its label'`: `getByRole('navigation', { name: 'Tabs' })`.
  - `'marks the current tab and only it'`: exactly one link has `aria-current="page"`.
  - `'renders search as its own round button beside the capsule, not as a fifth tab'`: the search link sits outside the
    `[data-slot=tab-bar-tabs]` list, its accessible name is the `search.label`, and it carries `aria-current="page"`
    when `search.current`.
  - `'sits at the foot over the safe area at the bottom placement'`: the root class contains `fixed`, `bottom-0` and
    `pb-[max(env(safe-area-inset-bottom),--spacing(2))]`.
  - `'sits centred at the top at the top placement, with the sidebar toggle at its start'`: `top-6` and
    `justify-center`, and `[data-slot=tab-bar-toggle]` comes first in DOM order.
  - `'draws the capsule and the search circle in glass, and the selected pill as a fill inside it, never glass on glass'`:
    the capsule and the circle carry `material-glass`; `[data-slot=tab-bar-selection]` carries `bg-foreground/10` and no
    `material-*` and no `backdrop-*`.
  - `'is server-rendered: no hooks'`: the module has no `'use client'`.
  - `'has no axe violations'`.
- [x] `pnpm --filter @altshelf/web test __tests__/components/storefront/tab-bar.test.tsx` fails on the missing module.
- [x] Implement `TabBar` as a server component:
  - a `nav` holding a `ul` of `Link`s with icon above label;
  - label in `text-caption` (10/12), weight 600 when current;
  - the current tab's glyph in `text-primary`;
  - 44 px minimum targets;
  - all of it inside the `material-glass rounded-full` capsule.

  The search `Link` is a separate 56 px `material-glass rounded-full` circle, and `sidebarToggle` renders before the
  capsule. Words arrive as props.

- [x] The tests pass. Add the story: bottom and top placements, with Search current, in both schemes, at 390 and 1180.
- [x] `pnpm check`; commit `feat(web): the floating tab bar, bottom on a phone and top on a tablet`; `pnpm plan:status`.

**As built (2026-12-23).** The approved design's measures replace the ones above: the phone's bar floats 14 px over the
foot, or 8 px into the home indicator's inset, at most 440 px wide between the gutters, with a 62 px capsule and a 62 px
Search; the iPad's is a 48 px capsule of words alone. `material-glass` leaves the current glyph at 1.9:1 over a black
page, so the bars have a sixth material, `material-bar`, with the sidebar's fill from amendment 38: white at 0.78 is the
thinnest light foot that keeps that glyph at 3:1.

### Task 26: the chrome is chosen by device class, and the menu bar goes

**Files.**

- Modify:
  - `apps/web/modules/hub/chrome.tsx`, `apps/web/modules/storefront/chrome.tsx`;
  - `apps/web/components/storefront/sidebar.tsx`: the `variant` becomes `'rail' | 'panel'`;
  - `apps/web/components/storefront/footer.tsx`: rendered under `desktop:` only;
  - `apps/web/__e2e-tests__/layout.spec.ts`, `apps/web/__e2e-tests__/sheets.spec.ts`;
  - `apps/web/scripts/capture-pages.ts`: its `WIDTHS = [390, 834, 1440]`, which today carry no touch, become
    `DEVICE_CLASSES`;
  - `apps/web/messages/en-GB.json` and `apps/web/messages/de.json`: `hub.games`, `hub.tabs`, `hub.today`.
- Create: `apps/web/modules/shell/tabs.ts`, `apps/web/__e2e-tests__/support/device-classes.ts`.
- Delete: `apps/web/components/storefront/menu-bar.tsx`, its test and its story.
- Test: `apps/web/__tests__/modules/hub/chrome.test.tsx`, `apps/web/__tests__/modules/storefront/chrome.test.tsx`,
  `apps/web/__tests__/modules/shell/tabs.test.ts`.

**Interfaces.**

- Consumes: `TabBar` (Task 25); the `phone:`, `tablet:` and `desktop:` variants (Task 2).
- Produces:
  - `hubTabs(words: (key: string) => string, current: HubTab | undefined): readonly TabItem[]` in
    `modules/shell/tabs.ts`, with `HubTab = 'today' | 'apps' | 'games' | 'sources'`.
  - `GAMES_HREF = '/categories/games'`. Task 47 changes it to `/games`.
  - `DEVICE_CLASSES` in `__e2e-tests__/support/device-classes.ts`:
    `readonly { name: 'phone' | 'tablet' | 'desktop' | 'phone-landscape'; viewport: { width: number; height: number }; hasTouch: boolean; isMobile: boolean }[]`,
    with these entries:
    - `phone`: 390×844, touch;
    - `tablet`: 1180×820, touch;
    - `desktop`: 1440×900, mouse;
    - `phone-landscape`: 900×400, touch.

    `layout.spec.ts`, `capture-pages.ts` and Task 60's screenshot tests all read it. `isMobile` is set only where the
    browser supports it (Chromium).

  - `HubChrome`'s `section` prop becomes `HubTab | 'search'`. `'news'` is gone: News is reached from Today.

- [x] Failing tests first for the top of the screen (added on 2026-12-23; no task built it): with
      `env(safe-area-inset-top)` above zero, the phone and tablet chromes, a page's title and the product page's buttons
      start below it, as the approved design does with `max(…, env(safe-area-inset-top))`, and the sides, whose inset is
      part of `--gutter`, clear a notch in landscape. Nothing that takes a tap sits under the clock or the Dynamic
      Island.
- [x] Failing tests:
  - `tabs.test.ts`, `'lists Today, Apps, Games and Sources in that order, with their glyphs'`: hrefs
    `['/', '/apps', GAMES_HREF, '/sources']`; icons `Home01Icon`, `DashboardSquare01Icon`, `GameController01Icon` and
    `LibraryIcon`.
  - `chrome.test.tsx` (hub),
    `'renders the phone tab bar, the tablet tab bar and the sidebar, each under its own device class'`:
    `[data-slot=tab-bar][data-placement=bottom]` has a `phone:` display class and `hidden` otherwise; the top bar has
    `tablet:`; `[data-slot=storefront-sidebar]` has `desktop:`.
  - `'has no menu bar'`: there is no `[data-slot=menu-bar]`.
  - `'makes the chrome root the one isolated group, and main a plain block'`, which pins spec §4.2 rule 3: the root has
    `relative isolate`, and `main#main` has neither `isolate` nor any `z-` class.
  - The same three assertions in the storefront chrome's test.
- [x] Write `support/device-classes.ts`. `layout.spec.ts`: rewrite the matrix as one case per `DEVICE_CLASSES` entry,
      with `test.use` taking the entry's viewport, `hasTouch` and `isMobile`:
  - `phone`: the phone tab bar only.
  - `tablet`: the top tab bar only.
  - `desktop`: the sidebar only.
  - `phone-landscape`: the **phone** tab bar.
  - `'the tab bar and the store switcher fit German at 320 px'`: at 320 × 568 with touch, on `/de`, each tab label's
    `scrollWidth` is at most its `clientWidth`, no label wraps to a second line, and the bar's right edge is inside the
    viewport; the same for the store picker chip on Today.

  `capture-pages.ts` iterates `DEVICE_CLASSES` in place of `WIDTHS`. Each case first asserts its media guard, for
  example `matchMedia('(pointer: coarse)').matches`, so an emulation that silently failed cannot pass. Also keep
  `'exactly one navigation is on screen'` per case. The reading-order test becomes skip link, then content, then tab bar
  on the phone.

- [x] `sheets.spec.ts`: the menu-drawer test is deleted here and replaced in Task 28.
- [x] `docs/patterns/storefront-review.md`: its three review sizes become a phone at 390 × 844 with touch, a tablet at
      1180 × 820 with touch and a desktop at 1440 × 900 with a mouse, citing `DEVICE_CLASSES` (redesign §4.1).
- [x] Run the unit tests and `pnpm e2e layout.spec.ts`; they fail. Not seen to fail: this was built while tests could
      run only on GitHub.
- [x] Implement:
  - Both chromes render `<TabBar placement='bottom' className='hidden phone:flex' …/>`,
    `<TabBar placement='top' className='hidden tablet:flex' …/>` and the sidebar `hidden desktop:flex`.
  - The tabs come from `hubTabs`; search links to `/apps` until Task 51 moves it to `/search`.
  - `main` loses `isolate` and the root gains `relative isolate`.
  - Delete `MenuBar` and the sidebar's `drawer` variant.
  - Content gets `phone:pb-28` so the floating bar never covers the last row, and `tablet:pt-23`.
- [x] Unit and e2e tests pass in Chromium and WebKit.
- [x] `pnpm check`; commit `feat(web): one chrome per device class, and the menu bar retires`; `pnpm plan:status`.

**As built (2026-12-23).** The glyphs are amendment 29's. An iPad's page starts at the bar's own offset and 72 px, which
is `pt-23` where the status bar takes nothing and more where it does. `--gutter` replaces 25 and 40 px as the inset of
every page but Today, whose body is the Today tasks' to rewrite; the shelves keep their own bleed until theirs. The
`--bar` token went with the menu bar, its one user. `DEVICE_CLASSES` also says which class a screen is, because a phone
on its side is one. The unit tests render under one device class at a time (`helpers/device-class.ts`), as a reader
does.

### Task 27: the sidebar is a floating glass panel, headed by the store switcher

**Files.**

- Modify:
  - `apps/web/components/storefront/sidebar.tsx`;
  - `apps/web/modules/hub/categories.ts`: add `CATEGORY_MINIMUM_APPS`;
  - `apps/web/modules/hub/chrome.tsx`, `apps/web/modules/storefront/chrome.tsx`.
- Create:
  - `apps/web/app/[locale]/(hub)/layout.tsx`;
  - `apps/web/modules/hub/visible-categories.tsx`;
  - `apps/web/components/storefront/sidebar-panel.tsx`, `apps/web/stories/storefront/sidebar-panel.stories.tsx`.
- Test:
  - `apps/web/__tests__/components/storefront/sidebar.test.tsx`;
  - `apps/web/__tests__/components/storefront/sidebar-panel.test.tsx`;
  - `apps/web/__tests__/modules/hub/visible-categories.test.tsx`.

**Interfaces.**

- Consumes:
  - `LogoMark({ size, variant, tone, className })` and `Wordmark({ className })` from `packages/ui/src/brand/` (Task 9);
  - `hub().categories(store)` (`apps/web/data/hub.ts`);
  - `StoreMenu` (unchanged API).
- Produces:
  - `CATEGORY_MINIMUM_APPS = 6`;
  - `VisibleCategoriesProvider({ categories, children })` and `useVisibleCategories(): readonly Category[]`;
  - `SidebarPanel(props: { label: string; toggleLabel: string; children: React.ReactNode })`. The toggle it renders is
    what the top `TabBar` receives as `sidebarToggle`.

- [x] Amendment 38 holds here: a failing test computes this bar's words and glyphs over pure black and pure white, in
      both schemes.
- [x] Failing tests, `sidebar.test.tsx`:
  - `'floats as a glass panel 12px from the window with 28px corners and no border'`: the rail carries `material-glass`,
    `m-3`, `rounded-3xl`, `sticky` and `top-3`, and no `border-e`.
  - `'heads itself with the store switcher: the small mark, the wordmark, then "for every store ⌄"'`: inside
    `[data-slot=sidebar-lockup]`, in DOM order, come `[data-slot=logo-mark]` with `data-variant=small` at 28 px, then
    `[data-slot=wordmark]`, then `[data-slot=store-menu-trigger]` whose text is `'for every store'`.
  - `'uses a plain fill for its search field, never glass inside glass'`: the field's `InputGroup` carries
    `bg-foreground/6` and no `material-*` and no `backdrop-*`.
  - `'lists the categories the provider says are visible, without games'`.
  - `'shows the source's own group only inside a source'` (the existing `sections` prop, restyled).
  - `'keeps Settings at its foot'`: `[data-slot=sidebar-settings]` appears last. Task 28 fills it.
- [x] Failing test, `visible-categories.test.tsx`:
      `'keeps the categories with at least CATEGORY_MINIMUM_APPS apps, leaving out games and other'`. Given counts
      `{ utilities: 252, games: 137, entertainment: 48, social: 39, 'photo-video': 18, lifestyle: 5, developer: 2, other: 3515 }`,
      it gives `['utilities', 'entertainment', 'social', 'photo-video']`.
- [x] Failing test, `sidebar-panel.test.tsx`:
  - `'opens the sidebar as a floating glass panel from the start edge'`: Base UI `Sheet` side `left`; the popup carries
    `material-glass` and `rounded-4xl`; it is inset `--spacing(3)`; it renders in a portal (its closest
    `[data-slot=hub-chrome]` is null).
  - `'closes on navigation and on Escape'`.
  - `'has no axe violations'`.
- [x] Run them; they fail.
- [x] Implement:
  - `(hub)/layout.tsx` (server): `const counts = await hub().categories('all')`, wrapped in `VisibleCategoriesProvider`.
  - The sidebar restyle, with the lockup's `Link` around `LogoMark` and `Wordmark` and `aria-label={props.name}`.
  - `SidebarPanel` on the vendored `sheet`.
  - Both chromes pass
    `sidebarToggle={<SidebarPanel …><StorefrontSidebar {...sidebar} variant='panel' /></SidebarPanel>}` to the top bar.
- [x] The tests pass. Stories: sidebar in both schemes over a page with the wash; the panel open at 1180.
- [x] `pnpm check`; commit `feat(web): the sidebar floats in glass under the store switcher`; `pnpm plan:status`.

**As built (2026-12-23).** The rail's glass is `material-bar`, whose fill is amendment 38's, and the panel's is
`material-glass-thick` at the rail's 28 px corners, on UI SDK's drawer, so a finger can push it back. The selected row
is a tenth of the label colour in both, because the accent leaves its glyph at 2.6:1 in dark; the quiet words and the
placeholder are the label colour at 75 %, because the secondary label is short of AA on glass. Rows are 34 and 30 px
under a pointer and 44 under a finger. `VisibleCategoriesProvider` takes the counts and `useCategoryGroup` puts them in
words, for both chromes. The Wordmark is Task 9's.

### Task 28: `settings-sheet` holds the preferences on every device

**Files.**

- Create: `apps/web/components/storefront/settings-sheet.tsx`, `apps/web/stories/storefront/settings-sheet.stories.tsx`.
- Modify:
  - `apps/web/components/storefront/page-title.tsx`: add `accessory?: React.ReactNode`;
  - `apps/web/components/storefront/sidebar.tsx`: the foot;
  - `apps/web/app/[locale]/(hub)/page.tsx`: the settings button in Today's title;
  - `apps/web/__e2e-tests__/sheets.spec.ts`;
  - the messages, namespace `settings`: `title`, `open`, `language`, `sensitiveLabel`, `sensitiveBlur`, `sensitiveShow`,
    `noticesLabel`, `noticesReset`, `about`, `github`.
- Delete: `apps/web/components/storefront/theme-toggle.tsx`, its test and its story. Its `Segmented` binding moves into
  the sheet.
- Test: `apps/web/__tests__/components/storefront/settings-sheet.test.tsx`,
  `apps/web/__tests__/components/storefront/page-title.test.tsx`.

**Interfaces.**

- Consumes: `ResponsiveDialog` (packages/ui); `Segmented` and `SegmentedOption`; `usePreference`; `SensitiveMode` and
  `SENSITIVE_MODES` (`modules/shell/preferences.ts`); `StorePicker`'s trigger (Task 29).
- Produces:
  - `SettingsSheet(props: SettingsSheetProps)`, with
    `SettingsSheetProps { trigger: React.ReactElement; words: SettingsWords; appearance: readonly SegmentedOption<'system' | 'light' | 'dark'>[]; locales: readonly { label: string; href: string; locale: string; current: boolean }[]; store: React.ReactNode; links: readonly { label: string; href: string; external?: boolean }[] }`.
  - `SettingsButton({ label })`: a 44 px `material-glass` circle holding `Settings01Icon`, used as the trigger.

- [x] Failing tests, `settings-sheet.test.tsx`:
  - `'lists spec §9's rows in order: appearance, language, store, sensitive content, notices, about'`: the row headings
    come in that order.
  - `'switches the theme through next-themes'`.
  - `'sets sensitive content to Blur or Show, and html[data-nsfw] follows'`.
  - `'Reset clears the dismissed notices'`: after a click, `localStorage.getItem('notices')` is `null`.
  - `'shows every locale as the same page in that language'`.
  - `'is a drawer on a phone and a dialog elsewhere'`, using `__tests__/helpers/match-media.ts`.
  - `'has no axe violations'`.
- [x] Failing test, `page-title.test.tsx`: `'puts an accessory at the trailing end of the large title'`.
- [x] Failing e2e, `sheets.spec.ts`: `'the settings sheet is how a phone reaches the preferences'` at 390 with touch. It
      taps the settings button in Today's title, sees "Appearance", picks Dark, and `html` gains `class="dark"`.
- [x] Run them; they fail. Not seen to fail: this was built while tests could run only on GitHub.
- [x] Implement the sheet on `ResponsiveDialog`, with its words as props. Fold `ThemeToggle` into it. The sidebar foot
      renders `SettingsSheet` with a text-row trigger; Today's `PageTitle` gets
      `accessory={<SettingsSheet trigger={<SettingsButton …/>} …/>}`.
- [x] Unit and e2e tests pass. Story: the sheet open on a phone and on a desktop, in both schemes.
- [x] `pnpm check`; commit `feat(web): one settings sheet, from Today's title and the sidebar's foot`;
      `pnpm plan:status`.

**As built (2026-12-23).** `modules/shell/settings.tsx` puts the sheet in the reader's words once, for Today's title and
both sidebars, and `use-store-options.ts` does the same for the stores. The button stands in Today's title on an iPhone
and an iPad; a desktop has the row at its sidebar's foot. A language's link carries its prefix even for the default one,
which is how the proxy learns the reader chose it. `hub.settings`, which nothing read, went.

### Task 29: `store-picker` is the store switcher's sheet on a phone

**Files.**

- Create: `apps/web/components/storefront/store-picker.tsx`, `apps/web/stories/storefront/store-picker.stories.tsx`.
- Modify:
  - `apps/web/app/[locale]/(hub)/page.tsx`: the "for every store ⌄" chip under the title;
  - `apps/web/components/storefront/settings-sheet.tsx`: the store row opens the picker.
- Test: `apps/web/__tests__/components/storefront/store-picker.test.tsx`.

**Interfaces.**

- Consumes (all from Task 15):
  - `storeOptions(words)` and `StoreOption { value; label; icon }` from `apps/web/modules/shell/store-options.ts`. The
    chromes and `StoreMenu` already read it.
  - `STORE_WORD_KEYS`.
  - the `settings.store*Line` messages.
  - `useStore()`.
- Produces:
  `StorePicker(props: { trigger: React.ReactElement; title: string; options: readonly StoreOption[]; lines: Readonly<Record<StoreFilter, string>>; note: string })`.

- [x] Failing tests:
  - `store-picker.test.tsx`,
    `'lists the same stores as the switcher, in its words and order, each with its line, the chosen one checked'`: given
    `storeOptions(words)`, the values equal `STORE_FILTERS` and the first label is `'every store'`.
  - `'choosing a store writes the cookie and asks for the page again'`: mock `router.refresh`.
  - `'is a drawer'` (a phone sheet).
  - `'has no axe violations'`.
- [x] Run them; they fail.
- [x] Implement:
  - `StorePicker` on `ResponsiveDialog`, with rows as `Item render=<button role='menuitemradio'>`;
  - the Today chip as a `buttonVariants({ variant: 'glass' })` pill reading "for every store ⌄", rendered under `phone:`
    only (the tablet and desktop use the switcher).
- [x] The tests pass. Story: the picker on a phone, in both schemes.
- [x] `pnpm check`; commit `feat(web): the store picker, the switcher's words as a phone sheet`; `pnpm plan:status`.

**As built (2026-12-23).** The rows are a radio group and not `menuitemradio` buttons: that role belongs in a menu,
whose arrow keys nothing here would answer, and the primitive has a radio's. The arrows move the check and a press,
Space or Enter chooses, because a choice asks for the whole page again. The pill is `material-glass` and not the `glass`
button, which is clear glass under white words, for artwork. `modules/shell/store-choice.tsx` puts the picker in the
reader's words for both places it opens from. The switch works as `StoreMenu` does it, through `useStore`.

**After its review (2026-12-24).** Amendment 39 holds: one pill at the end of the title on Today, Apps, every category,
Sources and a source's apps, and one sheet behind it; News, About and the version pages have none, as approved. The
settings circle and the chip under Today's title are gone. A store's icon is AltShelf's mark for every store and the
site's glyph on the key colour for the rest. (Since the Get batch, the same day, it is the store's own icon, from a file
of ours, and the glyph is what a failed one leaves.) The iPad's panel is on the dialog's engine, since `ceff265` keeps
the drawer's off every page: it no longer follows a finger, and has a Close. The phone's bar keeps its size while text
grows, its words stop at 12 px, and its shadow ends in the 14 px under it. The hub's error page stands at `[store]/`,
above the layout that counts the categories. Other is the sidebar's last category, and its rows are 44 px wherever a
finger can be, a laptop's touch screen included.

### Task 30: Phase F gate

- [ ] `pnpm check`, `pnpm test`, `pnpm e2e`.
- [ ] Capture `/`, `/apps`, `/sources`, a source and an app at 390 (touch), 1180 (touch) and 1440 (mouse) in both
      schemes, plus 900×400 touch. Exactly one chrome shows at each, the tab bar never covers the last row, and the
      sidebar floats over the page ground.
- [ ] Commit; `pnpm plan:status`.

---

# Phase G — the furniture

### Task 31: `lockup` is the one app row, with labels

**Files.**

- Create: `apps/web/components/storefront/lockup.tsx`, `apps/web/stories/storefront/lockup.stories.tsx`.
- Modify:
  - `packages/ui/src/components/badge.tsx`: the `trust` and `label` variants;
  - `apps/web/components/storefront/trust-badge.tsx`;
  - every `AppRow` importer: `components/storefront/lockup-columns.tsx`, `modules/storefront/app-list.tsx`,
    `modules/storefront/news-list.tsx`, `modules/storefront/app-detail.tsx`,
    `app/[locale]/(hub)/apps/[bundleId]/versions/page.tsx`, `app/[locale]/(hub)/news/page.tsx`,
    `app/[locale]/(hub)/sources/[slug]/apps/[bundleId]/versions/page.tsx`;
  - the row inside `components/storefront/search-card.tsx`;
  - the rows inside `components/storefront/available-from.tsx`;
  - `docs/ui-drift/` (badge);
- Delete: `apps/web/components/storefront/app-row.tsx`, its test and its story.
- Test: `apps/web/__tests__/components/storefront/lockup.test.tsx`; `packages/ui/__tests__/components/badge.test.tsx`
  (new).

**Interfaces.**

- Consumes: `IntentLink` (Task 16e) for the row's link, so a row prefetches on intent.
- Consumes: `Label` and `LABELS` from `@altshelf/constants/labels`; `AppView.labels` and `AppView.sensitive` (Task 22);
  `Sensitive`; `AppIcon`.
- Produces:
  - `Lockup(props: LockupProps)`, with
    `LockupProps { listing: Listing; href?: string; size: 64 | 56 | 48; tone?: 'plain' | 'on-colour'; heading?: boolean; rank?: number; pill?: string; action?: React.ReactNode; labelWords: Readonly<Record<Label, string>>; revealLabel?: string; morph?: boolean; className?: string }`.
  - `labelWordsOf(words: (key: string) => string): Readonly<Record<Label, string>>` in
    `apps/web/modules/shell/labels.ts`. It reads Task 22's messages: `labels.mature`, `tweaked`, `jailbreak`, `beta`,
    `palOnly` and `patreon`.

- [x] Failing tests, `lockup.test.tsx`. Port `app-row.test.tsx`'s behaviours under the new names (the row is the link;
      no link without `href`; the name and subtitle; the developer fallback; `heading`; `data-name`, `data-category` and
      `data-kinds`; long-word breaking; rank; axe), then add:
  - `'renders the action beside the link, never inside it'`, which pins nested-interactive: `action` is a sibling of the
    `a`, and `a button` is empty.
  - `'renders the pill as words inside the link when there is no action'`.
  - `'shows each label as a badge under the subtitle, in LABELS order, in the caller's words'`.
  - `'blurs the icon only for a mature listing'`: `Sensitive` wraps the icon iff `listing.app.sensitive`, which Task 22
    sets only for `'mature'`.
  - `'draws the icon at 64, 56 or 48 with the 22.5 % squircle'`: the icon's radius class is `rounded-icon`.
  - `'on colour, its words are white and its labels translucent white'`.
- [x] Failing test, `badge.test.tsx`, `'has a trust and a label variant on the token pair, at caption weight 600'`.
- [x] Run them; they fail.
- [x] Implement:
  - `Lockup` on `Item`. When `action` is given, the root is a `div` holding the `Item render=<Link>` and the action side
    by side.
  - The badge variants.
  - Migrate the seven importers, the search-card row and the available-from rows, passing `pill={label}` where they
    showed "View" and the per-copy pill where they showed Get.
  - Delete `AppRow`.
- [x] The tests pass. Story: every size and tone, with and without labels, with and without an action.
- [ ] `pnpm ui:diff`, and record the badge drift.
- [x] `pnpm check`; commit `feat(web): one lockup for every app row, with its labels`; `pnpm plan:status`.

### Task 32: `editorial-card` merges the hero card and the Today card

**Files.**

- Create: `apps/web/components/storefront/editorial-card.tsx`, `apps/web/stories/storefront/editorial-card.stories.tsx`.
- Modify:
  - `components/storefront/hero-carousel.tsx`;
  - `modules/storefront/source-detail.tsx`;
  - `app/[locale]/(hub)/page.tsx`;
  - `components/storefront/news-card.tsx`: its app row becomes `Lockup`.
- Delete: `apps/web/components/storefront/hero-card.tsx` and `apps/web/components/storefront/feature-card.tsx`, with
  their tests and stories.
- Test: `apps/web/__tests__/components/storefront/editorial-card.test.tsx`,
  `apps/web/__tests__/components/storefront/news-card.test.tsx`.

**Interfaces.**

- Consumes: `IntentLink` (Task 16e) for the card's link.
- Produces:
  - `EditorialCard(props: EditorialCardProps)`, with
    `EditorialCardProps { variant: 'expanded' | 'today'; listing: Listing; eyebrow: string; title?: string; blurb?: string; image?: string; tint?: React.CSSProperties; href: string; action?: React.ReactNode; pill?: string; labelWords: Readonly<Record<Label, string>>; level?: 2 | 3 | 4; revealLabel?: string; priority?: boolean; stretch?: boolean; className?: string }`.
  - `image` and `title`/`blurb` let Task 46's feature card show a news item's image and words over its app.

- [x] Amendment 35 holds here: a failing test computes white on this task's clear glass over white art, words at 4.5:1
      and a glyph at 3:1.
- [x] Failing tests. Port the behaviours of `hero-card.test.tsx` and `feature-card.test.tsx` into
      `editorial-card.test.tsx` under `describe('expanded')` and `describe('today')`, then add:
  - `'is a Luma card: 32px corners from tablet, 28 on a phone, the card ring and shadow'`: `rounded-4xl` and
    `phone:rounded-3xl`.
  - `'keeps the words' protection layer (recipe B) as a masked blur that is the only backdrop filter in the card'`. In
    the protection layer: `backdrop-blur-[40px]` and a `mask-image`. The chin's pill and action carry no
    `material-glass`. This is spec §4.2 rule 2. (2026-12-23: the approved card has no such layer. Its pictures stand
    above its words on a wash that is already blurred, so the words' protection is a shade from the foot to 62 % black,
    and the test holds that nothing in the card but the clear pill has a backdrop filter.)
  - `'is one stretched link, with the action laid over it as a sibling'`: `a::after` covers the card (`after:inset-0`);
    the action sits outside the `a` with `relative`, and no `z-` class wraps the protection layer. This is rule 3.
  - `'blurs its art only for mature listings'`.
  - `'when its art fails to load, it shows its tint ground and no broken image'`: fire `error` on the art `img`; the
    `img` is gone from the tree, the card keeps its `tint` style, and the title and the lockup are still present. The
    art takes an `onError` that swaps to the `Fill`; Task 46's spotlight header image does the same.
  - `news-card.test.tsx`, `'shows its app as a lockup'`.
- [x] Run them; they fail.
- [x] Implement `EditorialCard`, keeping each variant's anatomy and art handling (`Art` and `Fill`) from the two
      sources. Migrate the three importers; delete the two components.
- [x] The tests pass. Stories: both variants with art, tint-only, and mature, in both schemes.
- [x] `pnpm check`; commit `feat(web): one editorial card for the hero and Today`; `pnpm plan:status`.

### Task 33: the controls are glass: segmented, chips and search

**Files.**

- Modify:
  - `apps/web/components/storefront/segmented.tsx`: delete the `rows` variant; give `SegmentedOption` its own home;
  - `apps/web/components/storefront/category-chip.tsx`: onto shadcn `toggle`;
  - `apps/web/modules/hub/directory-filter.tsx`, `apps/web/modules/hub/browse.tsx`;
  - the search fields in `modules/hub/browse.tsx` and `modules/hub/directory-filter.tsx`.
- Create: `apps/web/modules/shell/options.ts`, holding `SegmentedOption`; its importers (store-menu, sidebar, and Task
  15's `store-options.ts`) move to it.
- Test: `apps/web/__tests__/components/storefront/segmented.test.tsx`,
  `apps/web/__tests__/components/storefront/category-chip.test.tsx`.

- [x] Failing tests:
  - `segmented.test.tsx`, `'is a glass track with a raised thumb'`: the track carries `material-glass` and
    `rounded-full`; the selected segment carries `material-thumb` (Task 3) and no other `material-*`.
  - `'has no rows variant'`: the variant keys equal `['default']`.
  - `category-chip.test.tsx`, `'is a Base UI toggle with aria-pressed, a glass pill, and tinted glass when pressed'`:
    `data-pressed` toggles `material-tinted` against `material-glass`.
  - `'renders a link-shaped chip as a badge link'` (unchanged).
- [x] Run them; they fail.
- [x] Implement:
  - Port the shape onto `Toggle`.
  - Page search fields are a `material-glass rounded-full h-10` `InputGroup`. The sidebar's stays a fill (Task 27).
    (2026-12-23: no page has a search field today. The one on the site is the sidebar's, so there was none to change;
    Tasks 49 and 51 bring theirs in this shape.)
  - Delete `rows`.
  - Move `SegmentedOption`.
- [x] The tests pass. Stories updated.
- [x] `pnpm check`; commit `feat(web): segmented controls, chips and search fields in glass`; `pnpm plan:status`.

### Task 34: ambient colour — one wash island, the product header, the four-corner gradient

**Files.**

- Create:
  - `apps/web/components/storefront/ambient.tsx`, `apps/web/stories/storefront/ambient.stories.tsx`;
  - `apps/web/lib/four-corner.ts`.
- Modify:
  - `apps/web/components/storefront/hero-carousel.tsx`: it renders `Ambient`;
  - `apps/web/components/storefront/hero.tsx`: recipe C;
  - `apps/web/components/storefront/category-tile.tsx`: recipe D;
  - `packages/ui/src/styles/globals.css`: the `ambient-*` utilities follow recipe A's numbers.
- Delete: `hero-strip.tsx` and `ambient-background.tsx`, with their tests and stories.
- Test:
  - `apps/web/__tests__/components/storefront/ambient.test.tsx`;
  - `apps/web/__tests__/components/storefront/hero.test.tsx`;
  - `apps/web/__tests__/lib/four-corner.test.ts`;
  - `apps/web/__tests__/components/storefront/category-tile.test.tsx`.

**Interfaces.**

- Consumes: `parseTint` and `toOklchParts` from `@altshelf/core/colors`.
- Produces:
  - `Ambient(props: { artworks: readonly (string | undefined)[]; label: string; children: React.ReactNode })`, the
    merged island.
  - `fourCornerGradient(colours: readonly string[]): string | undefined`.

- [x] Amendment 35 holds here: a failing test computes white on this task's clear glass over white art, words at 4.5:1
      and a glyph at 3:1.
- [x] Failing tests:
  - `four-corner.test.ts`, `'sorts the colours darkest first onto bottom-left, top-right, bottom-right and top-left'`:
    given four oklch strings, the result is exactly
    `radial-gradient(circle at 3% -50%, C4 20%, transparent 70%), radial-gradient(circle at -50% 120%, C1 40%, transparent 80%), radial-gradient(circle at 140% -50%, C2 60%, transparent 80%), radial-gradient(circle at 62% 100%, C3 50%, transparent 100%), C1`,
    with C1 the darkest by L.
  - `'repeats fewer than four colours cyclically'`.
  - `'is undefined for none'`.
  - `'drops near-black and greys (chroma < 0.02) as Apple does'`.
  - `ambient.test.tsx`, `'lays the wash in the chrome root behind everything and the strip follows its page'`: the wash
    box is `absolute inset-x-0 top-0 -z-10`, and its nearest positioned ancestor in a rendered `HubChrome` is the chrome
    root, so it runs under the sidebar. (2026-12-23: Task 26 makes the root positioned and `main` not. 2026-12-24: the
    branches have met, and the test renders the real `HubChrome`.)
  - `'renders no layer for a card whose artwork must not be painted'`.
  - `hero.test.tsx`,
    `'is recipe C: the icon blurred 70 and saturated 1.5 at 1.6, a rotated overlay copy, a gradient to 80 % black'`.
  - `'has no glow behind the icon'` (amendment 40).
  - `'wraps no z-index around its content, so the clear-glass Get and Share frost the field'`, pinning rule 3:
    `[data-slot=hero-content]` and its ancestors inside the hero carry no `z-` class.
  - `'is 286px tall from desktop and starts at the top of the screen on phone and tablet'`.
  - `category-tile.test.tsx`, `'paints recipe D from its apps' colours'`.
- [x] Run them; they fail.
- [x] Implement:
  - `Ambient` merges `HeroStrip` and `AmbientBackground`; the box measures against the chrome root (Task 26).
  - Rework `Hero` to recipe C. Its glass actions use `buttonVariants({ variant: 'glass' })`, which Task 3 points at
    `material-clear`.
  - `fourCornerGradient` uses `@altshelf/core/colors`.
- [x] The tests pass. Stories: the wash on Apps behind the floating sidebar, and an app and a source header, in both
      schemes.
- [x] `pnpm check`; commit `feat(web): the ambient wash, the product header and the four-corner gradient`;
      `pnpm plan:status`.

### Task 35: overlays are glass in the top layer, and the toast arrives

**As built (2026-12-24).** The toast is UI SDK's and not the registry's, which stands on Base UI (ADR 0049); its names
are the registry's. `ResponsivePopoverContent` also takes `closeLabel`, because every sheet has a Close. It has no
`anchor`: UI SDK's controller lets many triggers share one popover, and gives the toggle, the take-over, the focus and
the ARIA that an anchor had to imitate. A popover closes when the row that opened it leaves the page. `use-device-class`
replaces `use-mobile`. Sonner was gone already. The alert dialog is glass with the rest. For Task 40: the action sheet's
rows are key-coloured words on glass and run to the sheet's edge on a phone on its side; both go with it.

**Files.**

- Create:
  - `packages/ui/src/components/responsive-popover.tsx`;
  - `packages/ui/src/lib/device-class.ts`;
  - `packages/ui/src/hooks/use-device-class.ts`;
  - `packages/ui/src/components/toast.tsx`, through `pnpm ui:add toast`;
  - `apps/web/__tests__/conventions/glass-overlays.test.ts`.
- Modify:
  - `packages/ui/src/components/{popover,dropdown-menu,dialog,sheet,drawer,responsive-dialog}.tsx`;
  - `apps/web/app/[locale]/layout.tsx`: mount the toast provider;
  - `apps/web/components/storefront/share-button.tsx`, `source-url-chip.tsx` and `action-sheet.tsx`: their `sr-only`
    "Copied" regions become toasts;
  - `docs/ui-drift/{popover,dropdown-menu,dialog,sheet,drawer}.md`.
- Delete: `packages/ui/src/components/sonner.tsx`, `docs/ui-drift/sonner.md`, and the `sonner` dependency.
- Test:
  - `packages/ui/__tests__/components/responsive-popover.test.tsx`;
  - `packages/ui/__tests__/components/responsive-dialog.test.tsx`;
  - `packages/ui/__tests__/lib/device-class.test.ts`;
  - `apps/web/__tests__/components/storefront/share-button.test.tsx`.

**Interfaces.**

- Produces:
  - `PHONE_QUERY`, `TABLET_QUERY` and `DESKTOP_QUERY` (the Task 2 strings without `@media`);
    `type DeviceClass = 'phone' | 'tablet' | 'desktop'`; `useDeviceClass(): DeviceClass`.
  - `createPopoverController<Payload>()`, once per page, in a `useState`;
  - `ResponsivePopover({ controller?, onOpenChange?, children })`: UI SDK's popover, and on a phone its sheet;
  - `ResponsivePopoverTrigger({ controller?, payload?, render?, …button props })`, anywhere on the page;
  - `ResponsivePopoverContent<Payload>({ closeLabel, side?, align?, className?, children })`, whose `children` are a
    tree or `(state: { payload?: Payload; … }) => ReactNode`;
  - `ResponsivePopoverTitle`, `ResponsivePopoverDescription`, `ResponsivePopoverBody` and `ResponsivePopoverClose`.
  - `toast` and `ToastProvider` from `packages/ui/src/components/toast.tsx`, which the site reaches through
    `loadToast()` in `apps/web/lib/toaster.ts` and `Toaster` in the root layout, once the page is idle or a press needs
    one.

- [x] A dialog that opens over another one dims it and hides what would show past its edges: on an iPad, Settings over
      the store picker shows the picker behind it today. Phone sheets float at the approved 8 px, clear of the home
      indicator.
- [x] Failing tests:
  - `device-class.test.ts`, `'states the same three conditions as the stylesheet's custom variants'`: it reads
    `globals.css` and asserts each `@custom-variant` body contains the exported query.
  - `responsive-popover.test.tsx`:
    - `'is a drawer on a phone'`;
    - `'is a popover anchored to its trigger on a tablet and a desktop'`;
    - `'closes when the button that opened it is pressed again'`, and the rest of "one popover for many triggers";
    - `'renders into a portal, never inside its trigger's tree'`: the popup's `closest('[data-testid=host]')` is null;
    - `'has no axe violations'`.
  - `responsive-dialog.test.tsx`: `'is a drawer below 484px'` becomes
    `'is a drawer on a phone, by device class not width'`, and a 900×400 touch viewport is a drawer.
  - `glass-overlays.test.ts`, pinning spec §4.2 rules 1 and 4. For each of popover, dropdown-menu, dialog, sheet and
    drawer:
    - `'<name> paints its surface with material-glass'`;
    - `'<name> renders through a Portal'`;
    - `'<name> never fades the glass surface itself'`: the class string on the element carrying `material-glass`
      contains none of `fade-in`, `fade-out`, `opacity-0`, `transition-opacity` or `data-starting-style:opacity`.
    - `'the phone sheet floats 8px in with 38px corners'`: the drawer popup carries `rounded-5xl` and
      `--drawer-inset: --spacing(2)`.
    - `'dialogs take 32px corners and popovers and menus 28'`.
  - `share-button.test.tsx`, `'confirms a copy with a toast, not a hidden live region'`.
- [x] Run them; they fail.
- [x] Implement:
  - The device-class module and hook, through `useSyncExternalStore` over `matchMedia`.
  - `ResponsivePopover`.
  - Swap the overlay surfaces' `bg-popover` for `material-glass`.
  - Move each surface's fade onto an inner `[data-slot=*-body]` wrapper; the surface keeps its zoom or slide.
  - `pnpm ui:add toast`: restyle it to a glass capsule (the fade on its inner wrapper) and mount the provider.
  - Remove `sonner`.
- [x] The tests pass. Run `pnpm ui:diff` and write the drift entries. `pnpm --filter @altshelf/ui test` passes.
- [x] `pnpm check`; commit `feat(ui): glass overlays in the top layer, the responsive popover and the toast`;
      `pnpm plan:status`.

### Task 36: search suggests as you type

**Files.**

- Create:
  - `packages/ui/src/components/autocomplete.tsx`;
  - `apps/web/components/storefront/search-suggestions.tsx`,
    `apps/web/stories/storefront/search-suggestions.stories.tsx`.
- Modify:
  - `apps/web/components/storefront/sidebar.tsx`: its `SearchField` gains the suggestions; the GET form stays;
  - the messages, `hub`: `suggestionsLabel`, `suggestionsTopHits`, `suggestionsCategory`.
- Test: `packages/ui/__tests__/components/autocomplete.test.tsx`,
  `apps/web/__tests__/components/storefront/search-suggestions.test.tsx`.

**Interfaces.**

- Produces:
  - `Autocomplete`, `AutocompleteInput`, `AutocompletePopup`, `AutocompleteList`, `AutocompleteItem`,
    `AutocompleteGroup`, `AutocompleteGroupLabel` and `AutocompleteEmpty`: the parts of `@base-ui/react/autocomplete`,
    with shadcn `combobox`'s Luma classes and the popup on `material-glass` `rounded-3xl` in a portal.
  - `SearchSuggestions(props: { label: string; action: string; words: SuggestionWords })`.

- [x] Failing tests:
  - `autocomplete.test.tsx`: `'filters as the reader types and moves with the arrow keys'`;
    `'renders its popup in a portal'`; axe.
  - `search-suggestions.test.tsx`:
    - `'shows recent searches, matching categories and top hits from /api/v1/search'`, with MSW serving
      `/api/v1/search?q=emu`;
    - `'Enter submits the GET form to the results page'`;
    - `'works as a plain form without JavaScript'`: the server render has a `form` with `method="get"` and the `action`;
    - `'debounces its requests'`: one request for "emul" typed quickly.
- [x] Run them; they fail.
- [x] Implement. Recents come from `usePreference('recent-searches', '')`, a JSON list of up to 5; the fetch goes
      through the existing TanStack Query provider.
- [x] The tests pass. Story: the panel open over the page beside the sidebar, at 1440, in both schemes.
- [x] `pnpm check`; commit `feat(web): search suggestions as you type, in glass`; `pnpm plan:status`.

**Built, 2026-12-24.** On UI SDK's autocomplete, since Base UI is gone (ADR 0049); its popup part is
`AutocompleteContent`. The axe check is in `search-suggestions.test.tsx`, because `packages/ui` has none. Where it
differs:

- The suggestions load when the field is first used and take the plain field's place, with its words, caret and focus.
  The recent searches are Task 51's six. UI SDK's `useAsyncOptions` waits and cancels, and TanStack Query is not used
  here.
- Each suggestion is a link. Sources that match are suggested too, and names that are only near stand under "Closest
  matches". A mature app has its initial and no picture.
- A phone and an iPad have them on the Search tab and over the results. The field on a source's pages searches that
  source and suggests nothing, and neither does the sidebar's on the results, which change as the reader types.

### Task 37: the offline banner

**Files.**

- Create:
  - `apps/web/hooks/use-online.ts`;
  - `packages/ui/src/components/alert.tsx`, through `pnpm ui:add alert`;
  - `apps/web/components/storefront/offline-banner.tsx`, `apps/web/stories/storefront/offline-banner.stories.tsx`.
- Modify: both chromes, which mount the banner under the large title's band; the messages, `hub.offlineBanner`: "You're
  offline. Showing what you saw last."
- Test: `apps/web/__tests__/hooks/use-online.test.tsx`,
  `apps/web/__tests__/components/storefront/offline-banner.test.tsx`.

**Interfaces.**

- Produces: `useOnline(): boolean`, `true` on the server and when `navigator.onLine`; and
  `OfflineBanner(props: { message: string })`.

- [x] Failing tests:
  - `use-online.test.tsx`, `'follows the offline and online events'`.
  - `offline-banner.test.tsx`, `'says so in a status region while offline, and renders nothing online'`, with
    `role="status"`; and `'has no axe violations'`.
- [x] Run them; they fail.
- [x] Implement `useOnline` through `useSyncExternalStore`, and the banner on `alert` with `WifiDisconnected01Icon` and
      a glass capsule.
- [x] The tests pass. Add the story.
- [x] `pnpm check`; commit `feat(web): an offline banner over the page the reader last saw`; `pnpm plan:status`.

**Built, 2026-12-24.** The glyph is amendment 29's `WifiOff01Icon`. The status region is always in the page and empty
online, because a screen reader announces what arrives in a region and not a region that arrives. The capsule has its
own room under the title and then stays in sight, under every bar. `alert.tsx` is the registry's own.

### Task 38: every glass element frosts what is really behind it

**Files.**

- Create: `apps/web/__e2e-tests__/glass.spec.ts`, `apps/web/__e2e-tests__/support/glass-audit.ts`.

**Interfaces.**

- Produces: `auditGlass(page: Page): Promise<readonly GlassFinding[]>`, with
  `GlassFinding { selector: string; agreement: number; excused?: 'self-masked' | 'covered' }`.

**As built (2026-12-24),** where the measure asked for more than the steps below:

- What lies over a pane is asked every 16 px and not at nine points, between which a small menu fits.
- A pixel that is nearly its own opposite does not count, and a pane over middle grey is asked for black instead.
- A pane inside an element with a `clip-path` fails without a picture: Chromium puts its frost out in most frames, not
  in all.
- What is in a pane goes by its opacity. Hidden, a field loses the focus and its suggestions close.
- A view names the panes that may go unjudged, and any other that does fails. Glass on a pseudo-element fails too.
- The spec tests the measure as well, on panes put out in each of these ways. An iPad is among the screens.
- It found no fault in the pages of this date. An app's page and Sources are to be run again once `m4e/product` is in.

- [x] Write the audit:
  - Mark every element whose computed `backdrop-filter` is not `none`.
  - For each element, hide its children, make its own ground, border and shadow transparent, and capture its inner box
    twice: once with `backdrop-filter: none` and once with `invert(1)`. The inner box is inset by
    `min(0.3 × radius, w/4, h/4) + 2` px.
  - `agreement` is the share of pixels where the second capture equals 255 minus the first, per channel, within 28.
  - **Self-masked** means the element's own `mask-image` is not `none`. **Covered** means `elementFromPoint` at nine
    interior points does not always land inside it.
- [x] Write `glass.spec.ts`, Chromium only:
      `test.skip(({ browserName }) => browserName !== 'chromium', 'WebKit does not paint backdrop-filter in screenshots')`.
  - It visits `/apps`, `/sources`, an app page, a source page and `/`.
  - It runs at 1440×900 (mouse) and at 390×844 (touch) in both schemes.
  - Overlays are opened: the store menu, the settings sheet, and the suggestions with "emu" typed.
  - It asserts every unexcused finding has `agreement >= 0.9`, naming the selector on failure.
- [x] Run `pnpm e2e glass.spec.ts`. Any failure is a layering bug: fix it in the component that owns it, by rule 1, 2 or
      3, until it passes. The spec says the audit caught every broken element in the canvas.
- [x] `pnpm check`; commit `test(web): every glass element frosts what is behind it`; `pnpm plan:status`.

### Task 38a: motion, and the affordances that need a mouse

**Files.**

- Modify:
  - `packages/ui/src/styles/globals.css`: the `::view-transition-*` rules;
  - `apps/web/components/storefront/tab-bar.tsx`;
  - `apps/web/components/storefront/shelf.tsx`;
  - `packages/ui/src/components/view-transition.tsx`, if pushed pages need a name it does not give.
- Test:
  - `apps/web/__tests__/conventions/stylesheet.test.ts`;
  - `apps/web/__tests__/components/storefront/tab-bar.test.tsx`;
  - `apps/web/__tests__/components/storefront/shelf.test.tsx`.

**As built (2026-12-24),** where the amended section or the browser asked for something else:

- Pages slid at first. That is gone (amendment 42), and with it the first test below and what it asks of `globals.css`.
- The tab bar's selection is all that moves, by a `ViewTransition` of its own in `tab-selection.tsx`. React names it for
  as long as it moves, and a press ends the move.
- `packages/ui`'s `view-transition` wrapper asked React for a name it no longer has, and nothing used it. It is gone.

- [x] Failing tests:
  - `stylesheet.test.ts`, `'pushed pages slide on phone and tablet and cross-fade with reduced motion'`. Under `phone:`
    and `tablet:`, `::view-transition-old(root)` and `::view-transition-new(root)` run a horizontal slide. Under
    `desktop:` and in `@media (prefers-reduced-motion: reduce)` they run a plain cross-fade.
  - `tab-bar.test.tsx`, `'the selection pill morphs between tabs'`. `[data-slot=tab-bar-selection]` carries a
    `view-transition-name` of `tab-selection` and `motion-reduce:transition-none`, and it is not glass, so it may fade
    (spec §4.2 rule 4 binds glass only).
  - `shelf.test.tsx`, `'shows paddles only where there is a mouse'`. The paddles' wrapper is `hidden desktop:flex`, so
    it has no `tablet:` or `phone:` display class, and an iPad never shows paddles (spec §4.1).
- [x] Run
      `pnpm --filter @altshelf/web test __tests__/conventions/stylesheet.test.ts __tests__/components/storefront/tab-bar.test.tsx __tests__/components/storefront/shelf.test.tsx`;
      they fail.
- [x] Implement:
  - the view-transition rules in `globals.css`, with the durations and curves of spec §20.7;
  - the selection's transition name in `TabBar`;
  - the paddles' device class in `Shelf`.

  Sheets and popovers already scale from their trigger without fading their glass (Task 35).

- [x] Run them and see them pass. Then check the phone and tablet push and the tab morph in Chromium with reduced motion
      on and off.
- [x] `pnpm check`. Commit:
      `feat(web): pushed pages slide and the tab selection morphs, and only a mouse gets     paddles`. Then run
      `pnpm plan:status`.

### Task 39: Phase G gate

- [ ] `pnpm check`, `pnpm test`, `pnpm e2e` (including `glass.spec.ts`), and `pnpm --filter @altshelf/ui test`.
- [ ] `story-coverage` passes: every new storefront component has a story, and every deleted one lost its story.
- [ ] Capture every page at 390 (touch), 1180 (touch) and 1440 (mouse) in both schemes. Check that content is solid,
      controls are glass, the wash runs under the sidebar, and no overlay shows the page sharp through its tint.
- [ ] Commit; `pnpm plan:status`.

---

# Phase H — Get, from anywhere

### Task 40: one Get flow per page, from any lockup

**Files.**

- Create:
  - `apps/web/components/storefront/get-flow.tsx`
  - `apps/web/modules/storefront/get-links.ts`
  - `apps/web/stories/storefront/get-flow.stories.tsx`
- Modify:
  - `packages/db/src/repository/catalog.ts` (`carriers`)
  - `packages/constants/src/catalog.ts` (`CarrierView`)
  - `apps/web/data/db/hub.ts` (`canonicalAppOf`)
  - `apps/web/lib/api/schemas.ts` (`carrierSchema`, `sourceDetailSchema`)
  - `apps/web/app/api/v1/apps/[bundleId]/route.ts` and `apps/web/app/api/v1/sources/[slug]/route.ts`
  - `apps/web/modules/hub/api-reference.tsx`
  - `apps/web/app/[locale]/layout.tsx` (mount the provider)
  - `apps/web/app/[locale]/(hub)/apps/[bundleId]/page.tsx`, `apps/web/app/[locale]/(hub)/sources/[slug]/page.tsx` and
    `apps/web/app/[locale]/(hub)/sources/[slug]/apps/[bundleId]/page.tsx`
  - `apps/web/components/storefront/available-from.tsx`
  - `apps/web/messages/en-GB.json` and `apps/web/messages/de.json` (a new `get` namespace)
- Delete: `apps/web/modules/storefront/install-actions.tsx`, `apps/web/components/storefront/action-sheet.tsx`, their
  tests and the `action-sheet` story.
- Test:
  - `packages/db/__tests__/repository/catalog.test.ts`
  - `apps/web/__tests__/modules/storefront/get-links.test.ts`
  - `apps/web/__tests__/components/storefront/get-flow.test.tsx`
  - `apps/web/__tests__/app/api/v1.test.ts`

**Interfaces.**

- Consumes:
  - Tasks 13–14: `clientFor`, `getModeFor`, `canAddSource`, `addSourceLink`, `installLink`, `STORE_IDS`, `storesFor`.
  - Task 15: `storeOptions(words)` for each row's glyph and name.
  - Task 29: the store one-liners that `StorePicker` takes as `lines`.
  - Task 16: `Carrier.downloadUrl` and `SourceDetail.hasPalApp`.
  - Task 31: `Lockup`'s `action` slot.
  - Task 35: `ResponsivePopover` and `useDeviceClass`. Every Get that opens it is a `ResponsivePopoverTrigger` with the
    provider's `controller` and `{ target, resolved }` as its `payload`. It opens on the press and loads inside, and has
    a `ResponsivePopoverTitle` while it loads too. A Get that goes straight to its store is a plain button.
- Produces, from `get-flow.tsx`, as built (2026-12-24):
  - `GetFlowProvider(props: { words: GetWords; engine: () => Promise<GetEngine>; loadsWhenIdle?: boolean; children: ReactNode })`.
    It holds the controller. The engine is what no page has in its first load: the panel, and what works out a store's
    link. It comes once the page is idle or with the first touch.
  - `GetButton(props: { target: GetTarget; label: string; resolved?: ResolvedTarget; tone?: 'list' | 'clear' | 'header'; name?: string; className?: string })`.
    Nothing opens the panel from code, so there is no public `useGetFlow`.
  - `getEngine` in `modules/storefront/get-panel.tsx`, and `Get` in `modules/storefront/get.tsx`, the provider with its
    words, for the layout.
- Produces, from `get-links.ts`:
  - `type GetTarget`: an app by `bundleId`, `name`, `kinds` and maybe the one `source` whose copy is meant, or a source
    by `slug` and `name`. `appTarget(listing, source?)` makes a row's.
  - `type ResolvedTarget = ResolvedApp | ResolvedSource`, told apart by `kind`; an app has `copies: readonly GetCopy[]`,
    a source its `feedUrl` and `hasPalApp`. `resolvedApp` and `resolvedSource` make them for a page that knows them.
  - `linkFor(store: StoreId, target: ResolvedTarget): string | null`.
  - `copyFor(store: StoreId, target: ResolvedTarget): GetCopy | null`, which picks the canonical copy first and then the
    first copy whose kinds the store installs.

- [x] If the sheet lists copies with their labels, their rows stand on a solid `bg-card` group: amber on bare glass
      falls to 3.5:1 over dark art. The contrast test covers that ground.
- [x] Amendment 35 holds here: a failing test computes white on this task's clear glass over white art, words at 4.5:1
      and a glyph at 3:1. (Held already by `token-contrast.test.ts`, for a card's foot and a header, where these Gets
      are.)
- [x] Failing test, `catalog.carriers`: "returns each carrier's kinds beside the download URL Task 16 added". Seed two
      sources carrying `com.example.app`, one with kinds `['ipa']` and one with `['pal']`. Assert each carrier's
      `kinds`. (Skip this test if Task 16 already returns them.)
- [x] Failing test, `get-links.test.ts`, under "a store's link for a resolved app":
  - `classic` gives `altstore-classic://source?url=https%3A%2F%2Ffeed.example%2Fapps.json`.
  - `feather` gives `feather://install/https://cdn.example/app-1.2.ipa` (raw, not encoded).
  - `livecontainer` gives `livecontainer://install?url=https%3A%2F%2Fcdn.example%2Fapp-1.2.ipa`.
  - `pal` on an `ipa`-only app is `null`.
  - `feather` on a copy whose download URL is `http://…` is `null`, since §7.2 drops a non-https URL at the flow.
  - `copyFor` prefers the canonical copy and falls back to the first installable one.
  - For a source target, `feather` is `null` when `hasPalApp` is true, and `livecontainer` is still a source link.
- [x] Failing test, `get-flow.test.tsx`:
  - "under every store a tap on a row's Get opens one sheet titled with the app's name and lists only the stores that
    can install it" (`STORE_IDS` filtered by `storesFor`).
  - "turning on Remember my choice and opening sets the store cookie".
  - "on a desktop a tap opens the popover with no store rows" (`useDeviceClass` stubbed to `'desktop'`).
  - "the row and its Get are siblings: no button inside a link".
  - axe clean.
- [x] Run them and see them fail: `pnpm --filter @altshelf/db test __tests__/repository/catalog.test.ts`, then
      `pnpm --filter @altshelf/web test __tests__/modules/storefront/get-links.test.ts __tests__/components/storefront/get-flow.test.tsx`.
- [x] `catalog.carriers` returns `apps.kinds`, beside Task 16's `downloadUrl`. `CarrierView` gains
      `kinds: readonly Kind[]` and `downloadUrl?: string`. `carrierSchema` gains `kinds` and `downloadUrl`;
      `sourceDetailSchema` gains `hasPalApp`. `api-reference.tsx` documents both.
- [x] `get-flow.tsx`, a client component, with one provider mounted in `app/[locale]/layout.tsx` inside `QueryProvider`.
      The layout passes `GetWords` built from `getTranslations('get')`; no component imports the translation runtime. On
      a tap:
  - `queryClient.fetchQuery(['get-target', target])` reads `/api/v1/apps/<id>` or `/api/v1/sources/<slug>` unless
    `resolved` was given; the app and source pages pass `resolved`.
  - The device class decides what opens. On the desktop it is always the popover (Task 42). On a phone or tablet, a
    chosen store goes straight to `linkFor`, with `location.assign` and Task 41's Opening state; with every store, the
    `ResponsivePopover` opens from the pill, its trigger.
  - The sheet lists the installable stores as a radio group, each row its glyph, name and one-liner. Below are "Remember
    my choice" (shadcn `switch`), the tinted primary "Open in <store>" (an `<a href>` to the deep link, never routed)
    and "Copy link" (the AltShelf page address, `siteUrl(pagePath)`).
  - "Remember my choice" sets the store through `useStore` before following the link.
- [x] The app page hero, the source page's Add, the source's app page and `AvailableFrom`'s `installFor` render
      `GetButton` with `resolved`. Every `Lockup` call site fills `action` with
      `<GetButton target={{ kind: 'app', bundleId }} …/>` in place of the `pill` words; `grep -rn "pill=" apps/web`
      finds none left. Delete `InstallActions`, `ActionSheet` and their tests and story; the `CLIENT_FOR` map goes with
      them.
- [x] Messages (en-GB, then de) in a new `get` namespace:
  - `title` "Get {name}"; `addTitle` "Add {name}";
  - `remember` "Remember my choice"; `open` "Open in {store}";
  - `copyLink` "Copy link"; `copied` "Copied";
  - `footnote` "AltShelf never hosts apps. {name} comes straight from {source}."
- [x] Run them and see them pass; then the story (a lockup row with the flow at 390, 1180 touch and 1440 in both
      schemes); `pnpm check`.
- [x] Commit: `feat(web): one Get flow per page, from the app page or any lockup`, then run `pnpm plan:status`.

### Task 41: Opening — the toast and the pill's spinner

**Paid (2026-12-24).** The guide's five store rows (`GuideStores` in `apps/web/modules/hub/guide.tsx`) each lead to
`homeOf` their store: step 1 sends the reader to the store's own page.

**Files.**

- Modify: `apps/web/components/storefront/get-flow.tsx`, `packages/constants/src/stores.ts`, and the `get` messages in
  both catalogues.
- Test: `apps/web/__tests__/components/storefront/get-flow.test.tsx` and `packages/constants/__tests__/stores.test.ts`.

**Interfaces.**

- Consumes: Task 35's toast, which is not in the first load: `const { toast } = await loadToast()` from
  `apps/web/lib/toaster.ts`. There is no manager and no `add`: it is `toast(title, options)`, which returns an id, and
  `toast.dismiss(id)`. Call `location.assign` without waiting for it, so that the store opens within the press.
- Produces: `homeOf(store: StoreId): string` in `packages/constants/src/stores.ts`.

- [x] Failing tests:
  - "opening with a store chosen shows a toast `Opening SideStore…` with `Didn't open? Get SideStore` linking to
    `homeOf('sidestore')`". From Task 35's review: "UI SDK announces the title and the description, not the action. With
    'Didn't open? Get SideStore' as the action, a listener hears only 'Opening SideStore…'. Fix in Task 41: 'Didn't
    open?' as the `description`, 'Get SideStore' as the action." So `get.didntOpen` below is two messages, and a press
    on the action closes the toast unless it says `dismiss: false`.
  - "the pill shows a spinner, with `aria-busy`, until the page is hidden or four seconds pass".
  - "when the store's app is not installed, the page stays visible and the toast stays": after two seconds with
    `document.visibilityState` still `visible`, the toast is still open and its `Didn't open? Get SideStore` link is
    focusable; it closes when the page becomes hidden or the reader dismisses it, never on a timer.
  - In `stores.test.ts`, "every store has an https home": `homeOf` for each of `STORE_IDS` starts with `https://`.
- [x] Run them and see them fail.
- [x] `homeOf`: pal and classic → `https://altstore.io`; sidestore → `https://sidestore.io`; feather →
      `https://github.com/claration/feather`; livecontainer → `https://github.com/LiveContainer/LiveContainer`. Open
      each address once to confirm it before writing it.
- [x] The Opening state is a `useState` in `GetButton`: the spinner clears on `visibilitychange` to hidden or after 4 s;
      the toast closes only on hidden or dismissal. The spinner is shadcn `spinner`. The toast is Task 35's.
- [x] Messages: `get.opening` "Opening {store}…" and `get.didntOpen` "Didn't open? Get {store}".
- [x] Run them and see them pass; `pnpm check`.
- [x] Commit: `feat(web): Get says it is opening the store, and how to get the store if it did not open`, then run
      `pnpm plan:status`.

### Task 42: the desktop popover — a QR code drawn on the server

**Files.**

- Create:
  - `apps/web/lib/qr.ts`
  - `apps/web/app/api/qr/route.ts`
- Modify:
  - `pnpm-workspace.yaml` (catalog: `uqr`)
  - `apps/web/package.json`
  - `apps/web/components/storefront/get-flow.tsx`
  - the `get` messages
- Test:
  - `apps/web/__tests__/lib/qr.test.ts`
  - `apps/web/__tests__/app/api/qr.test.ts`
  - `apps/web/__tests__/components/storefront/get-flow.test.tsx`

**Interfaces.**

- Produces:
  - `qrSvg(text: string): string`, server-only.
  - `GET /api/qr?path=<site path>`, answering `image/svg+xml`.

- [x] Failing test `qr.test.ts`: `qrSvg('https://altshelf.app/apps/com.rileytestut.Delta')` starts with `<svg`, has
      `viewBox="0 0 N N"` where `N` is `encode(text).size` from `uqr` plus the quiet zone, and gives the same string
      twice.
- [x] Failing test `qr.test.ts` (route):
  - `/api/qr?path=/apps/com.rileytestut.Delta` answers 200 with `content-type: image/svg+xml`.
  - `path=https://evil.example` answers 400.
  - `path=/de/sources/altstore` answers 200.
  - A path that is not an app or source page answers 400.
- [x] Failing test `get-flow.test.tsx`: "the desktop popover shows `Get Delta on your iPhone`, the QR image for the
      app's page, `Scan with your iPhone camera`, Copy link and the footnote, and no store rows".
- [x] Run them and see them fail.
- [x] `qrSvg` encodes with `uqr` and draws the modules as one `<path>`. It is adapted from the `@hirael/qr-code`
      registry item's renderer: read its licence first and keep the notice if it asks for one. The route:
  - accepts only `^/(?:[a-z]{2}(?:-[A-Z]{2})?/)?(?:apps|sources)/[^?#\s]+$`;
  - encodes `siteUrl(path)`;
  - answers with `PUBLIC_CACHE`, inside the API's `withinRateLimit`.

  The popover renders `<img src="/api/qr?path=…" alt="">`, so no encoder ships to the browser.

- [x] Messages: `get.scanTitle` "Get {name} on your iPhone" and `get.scan` "Scan with your iPhone camera".
- [x] Run them and see them pass; check that `pnpm size-limit` reports no growth in the client bundle; `pnpm check`.
- [x] Commit: `feat(web): the desktop Get is a QR code to scan with the iPhone, drawn on the server`, then run
      `pnpm plan:status`.

### Task 43: not for your store

**Files.**

- Create:
  - `apps/web/components/storefront/not-for-your-store.tsx`
  - `apps/web/stories/storefront/not-for-your-store.stories.tsx`
- Modify:
  - `apps/web/app/[locale]/(hub)/apps/[bundleId]/page.tsx` and
    `apps/web/app/[locale]/(hub)/sources/[slug]/apps/[bundleId]/page.tsx`
  - Task 31's `apps/web/components/storefront/lockup.tsx` call sites, through `GetButton`
  - the `app` messages
- Test:
  - `apps/web/__tests__/components/storefront/not-for-your-store.test.tsx`
  - `apps/web/__tests__/app/apps/canonical.test.tsx`

**Interfaces.**

- Produces:
  `NotForYourStore(props: { current: string; stores: readonly { id: StoreId; name: string }[]; switchLabel: (name: string) => string })`,
  a client component, because it sets the store through `useStore`.

- [x] Failing tests:
  - "with SideStore chosen, a PAL-only app shows no Get, the line `Not available on SideStore`, and one button,
    `Switch to AltStore PAL`, which sets the store".
  - "when the remembered store cannot install the target, a Get tap opens this content with the switch, never a deep
    link" (in `get-flow.test.tsx`).
  - "changing the store while the sheet is open re-lists the stores and, if the new store cannot install it, shows this
    content" (in `get-flow.test.tsx`).
  - "a lockup whose kinds the chosen store cannot install renders no Get". This happens on the canonical page's "More
    from" and in Available from, the places a store-scoped read does not already filter.
  - axe clean.
- [x] Run them and see them fail.
- [x] Replace the app page's `unavailable` span with `NotForYourStore`. Its stores are `storesFor(app.listing.kinds)`,
      named from `settings`' store words; the switch is `useStore().set(id)`. `GetButton` renders nothing when the store
      is not `all` and is not in `storesFor(kinds)`.
- [x] Messages: `app.switchTo` "Switch to {store}".
- [x] Run them and see them pass; the story; `pnpm check`.
- [x] Commit: `feat(web): an app the store cannot install says which stores can, one tap away`, then run
      `pnpm plan:status`.

### Task 44: Phase H gate

**Files.** Modify `apps/web/__e2e-tests__/sheets.spec.ts` and `apps/web/__e2e-tests__/preferences.spec.ts`.

- [x] E2e, Chromium and WebKit:
  - "Get on a Today lockup opens the sheet on a phone (390×844, touch) and closes it".
  - "with Classic chosen, Get on a lockup tries `altstore-classic://source?url=`". In Chromium, assert the console
    message `Failed to launch 'altstore-classic://…' because the scheme does not have a registered handler.`; in WebKit,
    assert the Opening toast.
  - "with Feather chosen, Get tries `feather://install/https://`".
  - "on a desktop (1440×900, mouse) Get opens the QR popover, and Escape closes it".
  - "with SideStore chosen, a PAL-only app's page offers Switch to AltStore PAL".
- [x] `pnpm check`, `pnpm test`, `pnpm e2e`.
- [x] Captures of the sheet, the popover and the Opening toast at 390 (touch), 1180 (touch) and 1440 in both schemes;
      look at the glass over a busy page.
- [x] Commit: `test(web): Phase H gate — Get from anywhere on every device class`, then run `pnpm plan:status`.

---

# Phase I — the pages

### Task 45: Today's data, by rule from the feeds

**Files.**

- Create:
  - `packages/db/src/repository/today.ts` (add `./repository/today` to `packages/db/package.json`'s `exports`)
  - `apps/web/lib/daily.ts`
  - `apps/web/lib/clock.ts`
- Modify:
  - `apps/web/modules/hub/news-view.ts` (onto `now()`)
  - `packages/db/src/repository/news.ts` (`recent` de-duplicates)
  - `apps/web/data/hub-types.ts` (`TodayFront`; `HubRepository.today`)
  - `apps/web/data/db/hub.ts` (`todayOf`)
  - `apps/web/data/hub.ts`
  - `apps/web/__tests__/helpers/hub.ts` (a `TODAY` fixture and `stubHub` support)
- Test:
  - `packages/db/__tests__/repository/today.test.ts`
  - `packages/db/__tests__/repository/news.test.ts`
  - `apps/web/__tests__/lib/daily.test.ts`
  - `apps/web/__tests__/lib/clock.test.ts`
  - `apps/web/__tests__/data/db/hub.test.ts`

**Whose clock (2026-12-23, over the steps below where they differ).** A page is kept by the edge until the next
deployment (ADR 0048), and §7.6 wants a card that is stable within one. So Today's instant is the snapshot's last index
time, not the moment a page happens to be rendered: `todayOf` takes its `now` and its `day` from it, and `toNewsView`
decides "Pinned" by it. `ALTSHELF_NOW` still overrides it outside production. With no index time, `day` is `null`, as
below. No page and no mapping calls `new Date()` to decide what a reader sees.

**As built (2026-12-23).**

- `now(lastIndexedAt: Date): Date`, with the index time as its argument: a `now()` that needs none could only answer
  with the moment of rendering. Production is `VERCEL_ENV`, because the end-to-end suite runs `next start`, which sets
  `NODE_ENV` to production.
- `instantOf()` in `apps/web/data/db/instant.ts` is that instant, or `null` before the first run. Both repositories
  answer it as `instant()`. `toNewsView` requires it, so every page that shows news passes it, and `news.recent` takes
  it to leave out what is pinned.
- "Mature" is read in TypeScript, from `listing-labels.ts`, not in SQL: there is one rule. An app is mature by its
  catalogue row too, which holds while its labels are undecided. A source whose feed has not been read since an upgrade,
  and that no reviewer has trusted or flagged, is on no card: its own `nsfw` is not known (review, I1).
- A source that features apps of which none can be shown falls back to its first five, and a source with nothing to show
  is no candidate. A picks card holds at most five, as AltStore shows.
- A news item that mirrors repeat is one feature candidate, chosen after the mature filter, from the source News
  credits: trust, then slug (review, I2).
- `newAndUpdated` takes `now: Date | null` and leaves out a version dated more than a day after it (review, I3).
- `pickDaily` takes turns by the day's number, not by a hash of it: a hash repeats the day before about one day in as
  many as there are candidates. Spotlights and picks come by slug, and feature items are put in order of slug, then
  item, because an order by date moves along with the day. The picks take a plain turn, and `pickDailyApart` steps the
  spotlight round their source, because it has far more to choose from: never that source, and never yesterday's while
  four or more qualify (review, I4, and the re-review).
- A source whose last read failed (`status` `error`, which Source health calls not working) is no spotlight and no
  picks, because those cards invite the reader to add it. Its news can still be the feature (review, M9).
- `TODAY` in `__tests__/helpers/hub.ts` is what `today()` answers by default. Task 46 exports it when a test names it;
  knip refuses an export nobody imports.

**Interfaces.**

- Consumes: Task 21's `sourcesTable.feedNsfw`; Task 22's `catalog.labels` (`'mature'` from either flag) and
  `AppView.labels`.
- Produces, the `today` repository in `packages/db/src/repository/today.ts`:
  - `featureCandidates(db: Db, options: { now: Date; scope?: StoreScope }): Promise<FeatureCandidate[]>`, where
    `FeatureCandidate { item: NewsRow; source: SourceRow; app: AppRow }`.
  - `spotlightCandidates(db: Db, options: { scope?: StoreScope }): Promise<SpotlightCandidate[]>`, where
    `SpotlightCandidate { source: SourceRow; featured: AppRow[] }`.
  - `picksCandidates(db: Db, options: { scope?: StoreScope }): Promise<PicksCandidate[]>`, where
    `PicksCandidate { source: SourceRow; featured: AppRow[] }`.
  - `newAndUpdated(db: Db, options: { now: Date | null; limit: number; scope?: StoreScope }): Promise<CatalogRow[]>`.
- Produces, in `apps/web/lib/daily.ts`: `pickDaily<T>(items: readonly T[], day: string): T | undefined`, and
  `pickDailyApart<T>(items: readonly T[], day: string, isTaken: (item: T) => boolean): T | undefined`.
- Produces, in `apps/web/lib/clock.ts`: `now(lastIndexedAt: Date): Date`, honouring `ALTSHELF_NOW` outside production.
- Produces, in `apps/web/data/hub-types.ts`:
  - `TodayFront { day: string | null; feature?: { item: HubNewsItem; listing: Listing }; spotlight?: { source: SourceView; headerUrl: string; tint?: string; featured: readonly Listing[] }; picks?: { source: SourceView; listings: readonly Listing[] }; newAndUpdated: readonly Listing[]; popular: readonly Listing[]; topSources: readonly SourceView[]; news: readonly HubNewsItem[] }`.
  - `HubRepository.today(store: StoreFilter): Promise<TodayFront>`.

- [x] Failing tests, `today.test.ts`. Fixed `now = 2026-10-18T11:44:00Z`; fixture sources `clean`, `tweaked` (flags
      `['tweaked']`), `mature` (flags `['nsfw']`), `declared` (`feedNsfw: true`) and `blocked`.
  - `featureCandidates`:
    - "keeps an item with an image and an app the same source lists, dated in the last 30 days".
    - "widens to 90 days only when nothing qualifies in 30": items at −45 d only, so the −45 d item appears; add one at
      −10 d, and only it appears.
    - "excludes an item dated after now, and an undated one".
    - "excludes an item without `image_url`, and one whose `app_bundle_id` the source does not list".
    - "excludes mature sources, by flag and by the feed's own `nsfw`, but keeps tweaked ones".
    - "keeps at most one item per source per 7-day bucket, the newest": two `clean` items at −2 d and −3 d give one; −2
      d and −9 d give two.
    - "honours the store scope on the app".
    - "drops blocked sources".
  - `spotlightCandidates`:
    - "requires a header image that differs from the icon": `header_url = icon_url` is out; null is out.
    - "excludes mature sources".
    - "carries `featuredApps` in feed order, the first five that resolve".
    - "falls back to the source's first five apps in feed order (`apps.rowid`) when it lists none".
    - "answers by slug, whichever source is the most recently active" (2026-12-23, with §7.6).
  - `picksCandidates`:
    - "requires three or more featured apps that resolve under the scope": two is out, three is in.
    - "excludes mature sources".
  - `newAndUpdated`:
    - "the newest `latest_date` first, at most one per canonical source, limit 10": twelve rows over three sources, at
      most one per source.
    - "keeps tweaked and mature rows", because labels and blur handle them.
- [x] Failing test, `news.test.ts`: "`recent` drops a second item with the same title and date from a mirror, keeping
      the more trusted source's".
- [x] Failing tests, `daily.test.ts`:
  - "the same day picks the same item".
  - "thirty consecutive days over five items pick at least three different ones".
  - "an empty list picks nothing".
  - "no two days running give the same item when there are two".
  - "a malformed day throws a `TypeError`".
- [x] Failing test, `hub.test.ts` (data): "`today` composes §7.6".
  - The picks are `pickDaily` over the picks candidates.
  - The picks never come from the spotlight's source, with none, one, two or three spotlight candidates.
  - The feature is `pickDaily` over the feature candidates.
  - With no snapshot index time, `day` is `null` and the feature, spotlight and picks are absent.
- [x] Run them and see them fail:
      `pnpm --filter @altshelf/db test __tests__/repository/today.test.ts __tests__/repository/news.test.ts`, then
      `pnpm --filter @altshelf/web test __tests__/lib/daily.test.ts __tests__/lib/clock.test.ts __tests__/data/db/hub.test.ts`.
      Not seen to fail: this was built while tests could run only on GitHub.
- [x] `today.ts`: the four reads, as SQL over `news`, `sources`, `apps` and `catalog`, the way `news.recent` is written.
      The windows are measured from `options.now`, never `unixepoch()`. "Mature" is
      `flags contains 'nsfw' or feed_nsfw`. `pickDaily` takes the day's number modulo the length.
- [x] Failing test, `apps/web/__tests__/lib/clock.test.ts`:
  - "`now()` is `ALTSHELF_NOW` when it is set outside production".
  - "`now()` ignores it in production".
  - "`now()` throws on an unparseable value".
- [x] `clock.ts`; `data/db/hub.ts` (`statsOf`'s read time) and `news-view.ts` read `now()` instead of `new Date()`.
- [x] `todayOf` takes `now()` as §7.6's "now", and `day` as its UTC date (`toISOString().slice(0, 10)`).
  - It reads the four candidate sets, `catalog.shelf(db, 'popular', 15, scope)`, `topSourcesOf` and `newsOf`.
  - It picks the feature and the picks with `pickDaily`, and the spotlight with `pickDailyApart`, so that the two cards
    never show one source.
  - It maps rows through `toListing`, `toSourceView` and `toNewsItem`.
- [x] Run them and see them pass; `pnpm check`.
- [x] Commit: `feat(db): choose today's cards by rule from what feeds publish`, then run `pnpm plan:status`.

### Task 46: the Today page

**Corrected on 2026-12-24** (the maintainer, after Today was seen on the real catalogue): sources a store vouches for
are asked first for every card and for the sources to start with; the feature is the newest story of its tier; New and
updated holds twelve; two sources of one name are shown once. The rule is `packages/db/src/repository/vouched.ts`, and
the reason is in §7.6.

**Files.**

- Create:
  - `apps/web/components/storefront/source-spotlight.tsx`
  - `apps/web/components/storefront/picks-card.tsx`
  - their stories
- Modify:
  - `apps/web/app/[locale]/(hub)/page.tsx`
  - `packages/db/scripts/seed-e2e.ts`
  - the `hub` messages
- Test:
  - `apps/web/__tests__/app/home.test.tsx`
  - `apps/web/__tests__/components/storefront/source-spotlight.test.tsx`
  - `apps/web/__tests__/components/storefront/picks-card.test.tsx`
  - `apps/web/__e2e-tests__/storefront.spec.ts`

**Interfaces.**

- Consumes:
  - Task 31's `Lockup` and `labelWordsOf`, Task 32's `EditorialCard` (its `action` slot and `tint` style) and Task 34's
    `fourCornerGradient`.
  - Task 40's `GetButton`.
  - `PageTitle`'s `accessory`, already holding the store pill (amendment 39).
- Produces:
  - `SourceSpotlight(props: { source: SourceView; href: string; headerUrl: string; colours: readonly string[]; listings: readonly Listing[]; eyebrow: string; addButton: ReactNode; labelWords: Readonly<Record<Label, string>> })`.
  - `PicksCard(props: { title: string; href: string; colours: readonly string[]; listings: readonly Listing[]; labelWords: Readonly<Record<Label, string>> })`.

- [x] Amendment 35 holds here: a failing test computes white on this task's clear glass over white art, words at 4.5:1
      and a glyph at 3:1.
- [x] Failing tests, `home.test.tsx`, with the hub stubbed with `TODAY`:
  - "the sections come in §7.6's order: feature, spotlight, New and updated, the picks, Carried by the most sources, Top
    sources, News".
  - "with no feature candidate, the spotlight takes the first place".
  - "a card with no candidate is not rendered: no empty headings".
  - "tweaked lockups carry the `Tweaked build` label, and mature ones are blurred".
  - "no numbers ribbon, no category tiles, no per-category shelves".
  - "the title has the store pill on a phone and an iPad, and not on a desktop".
  - axe clean.
- [x] Failing tests for `SourceSpotlight` (the header image with `alt=""`, the source lockup with its Add, five lockups,
      the four-corner ground from `colours`) and `PicksCard` ("Picks from AltStore", three lockups, recipe D). axe clean
      for both.
- [x] Run them and see them fail.
- [x] Rewrite `Front` from `hub().today(store)`.
  - Feature: the today `EditorialCard` with `listing` (the item's app), `image` (the news image), `title` and `blurb`
    (the caption), and `action={<GetButton …/>}` beside the chin's lockup. Its `tint` is `tintStyle` of the item's tint,
    then the app's, then the source's.
  - Spotlight: `SourceSpotlight`, with `GetButton target={{ kind: 'source', slug }}` as its Add.
  - New and updated: the lockup shelf, linking to `/apps?sort=recent`.
  - Picks: `PicksCard`, titled `hub.picksFrom`.
  - Carried by the most sources (`ranked`) and Top sources: as today.
  - News: the shelf linking to `/news`.

  `BELOW_FOLD` stays on everything after the second section.

- [x] The e2e seed (`pnpm --filter @altshelf/db db:seed-e2e`) gains, so Today's e2e runs and Task 60's screenshots see
      every card:
  - a news item dated within 30 days of `ALTSHELF_NOW`, with an image and an app the same source lists;
  - a source with a header image that differs from its icon, and featured apps;
  - a second source with three or more featured apps that resolve, for the picks;
  - a mature source with news;
  - an app in the `games` category.
- [x] Messages: `hub.picksFrom` "Picks from {source}"; `hub.spotlightEyebrow` "Source spotlight"; `hub.featureEyebrow`
      "From {source}".
- [x] E2e `storefront.spec.ts`: "the home is Today: a feature card first, then the spotlight, then New and updated"
      replaces "a row of cards first".
- [x] Run them and see them pass; the stories; `pnpm check`.
- [x] Commit: `feat(web): Today is built from the feeds — news, a spotlight, picks, what is new`, then run
      `pnpm plan:status`.

### Task 47: Apps and Games

**Files.**

- Create: `apps/web/app/[locale]/(hub)/games/page.tsx`.
- Modify:
  - `packages/db/src/repository/catalog.ts` (`ShelfKind`; `featured`'s and `categories`' category argument)
  - `apps/web/data/db/hub.ts` (`shelvesOf` takes a scope over categories)
  - `apps/web/data/hub-types.ts`
  - `apps/web/modules/hub/apps-front.tsx`
  - `apps/web/modules/hub/browse-results.tsx`
  - `apps/web/app/[locale]/(hub)/categories/[category]/page.tsx` (the redirect)
  - `apps/web/app/sitemap.ts`
  - `apps/web/modules/shell/tabs.ts` (`GAMES_HREF`)
  - the `hub` messages
- Test:
  - `packages/db/__tests__/repository/catalog.test.ts`
  - `apps/web/__tests__/app/apps/browse.test.tsx`
  - `apps/web/__tests__/app/games.test.tsx`
  - `apps/web/__tests__/app/categories/category.test.tsx`
  - `apps/web/__e2e-tests__/browse.spec.ts`

**Interfaces.**

- Consumes: Task 27's `CATEGORY_MINIMUM_APPS` (6) and `VisibleCategoriesProvider`; Task 34's `Ambient`; `GAMES_HREF`.
- Produces:
  - `type CategoryScope = { only: string } | { except: string }`, accepted by `catalog.shelf` (through `ShelfKind`),
    `catalog.featured` and `catalog.categories`.
  - `HubRepository.shelves(store: StoreFilter, scope?: CategoryScope)`.
  - `AppsFront(props: { scope: CategoryScope })`.
  - The route `/games`.

- [x] (2026-12-24, seen on the joined site.) As approved, Apps' chips stand below the hero on a phone and an iPad and
      are not drawn on a desktop, where the sidebar lists the categories.
- [x] (2026-12-24.) The hero never shows one app twice: AltStore's source carries `AltStore` and its beta under the same
      name. `catalog.featured` leaves a beta out when its canonical source also carries an app of the same name that is
      not a beta; a beta with no such app stays. A failing test in `catalog.test.ts` first.
- [x] Failing tests:
  - `catalog.test.ts`: "`{ except: 'games' }` leaves games out of the featured shelf, the recent shelf and the category
    counts"; "`{ only: 'games' }` keeps only games".
  - `browse.test.tsx`: "the Apps front has no games, and its chips and tiles hide categories under
    `CATEGORY_MINIMUM_APPS`".
  - `games.test.tsx`: "Games has its large title, the hero with the wash and only games"; axe clean.
  - `category.test.tsx`: "`/categories/games` redirects permanently to `/games`".
  - `sitemap.test.ts`: the sitemap lists `/games`.
- [x] Run them and see them fail.
- [x] `CategoryScope` through the catalogue reads (`category <> ?` for `except`).
  - `AppsFront` takes the scope: Apps uses `{ except: 'games' }`, and Games `{ only: 'games' }`, which drops the chips
    and the per-category shelves.
  - The Games page is the Apps page's shell with `section='games'`; Task 26's tab bar lights it. `GAMES_HREF` in
    `apps/web/modules/shell/tabs.ts` changes from `/categories/games` to `/games`, and its test with it.
  - The category page calls next-intl's `permanentRedirect('/games')` for `games`, from `@/i18n/navigation`.
  - Chips, tiles and per-category shelves require `count >= CATEGORY_MINIMUM_APPS`.
- [x] (2026-12-23, from Task 45's review.) `catalog.shelf('recent')` has no upper limit on a version's date, so one a
      feed dates 2036 leads it until then. Leave out a version dated more than a day after the last index run, as
      `today.newAndUpdated` does; a failing test in `catalog.test.ts` first.
- [x] Messages: `hub.games` "Games".
- [x] E2e `browse.spec.ts`: "Games lists only games, and the old category address lands there".
- [x] Run them and see them pass; `pnpm check`.
- [x] Commit: `feat(web): Games is its own tab, and Apps leaves games to it`, then run `pnpm plan:status`.

**As built.** `/games/emulators` is the Emulators shelf's See All (amendment 23): one plain list, kept by its path like
Games. `hub().emulators(store)` answers both. A games row that is an emulator is one the run decided, in the `games`
category. `/games/recent`, `/games/name` and their pages are the whole list, where the shelves of games lead, and Apps'
newest list leaves games out as its shelf does. Every shelf runs to the edges of the screen, so the next card and the
edge of the next column show at any width, and ends its title with "See All" in the key colour. The hero is six apps at
most and none that a label warns about; a category with nothing else has no hero. The page wash is the card's colour
with its picture very soft over it.

### Task 48: the category page

**Files.**

- Modify:
  - `apps/web/modules/hub/category-front.tsx`
  - `apps/web/app/[locale]/(hub)/categories/[category]/page.tsx`
  - `packages/db/src/repository/catalog.ts` (`SearchSort` gains `'sources'`)
  - `apps/web/data/hub-types.ts` (`SearchQuery.sort`)
  - the `hub` messages
- Test:
  - `apps/web/__tests__/app/categories/category.test.tsx`
  - `packages/db/__tests__/repository/catalog.test.ts`

- [x] Failing tests:
  - "the sort `sources` orders by `source_count` descending, then trust, then newest".
  - "the category page is the wash, the large title with a back button, the hero card, a segmented sort (Most sources ·
    Recently updated · A–Z, Most sources first) and one lockup list; `?sort=recent` and `?sort=name` reorder it".
  - "the list pages at 48 with today's `Pagination`".
  - "Sources with Utilities lists the category's sources".
  - axe clean.
- [x] Run them and see them fail.
- [x] Read the list with `hub().search({ q: '', category, sort, offset, limit: 48 })`, using the `'all'` match the
      browse front already uses.
  - The sort is a nuqs parser over `sources | recent | name`, defaulting to `sources`.
  - The control is Task 33's glass `segmented`.
  - The hero is the category front's first featured listing, as today.
  - The sources shelf is `CategoryFront.sources`.
- [x] Messages: `hub.sortSources` "Most sources"; `hub.sortRecent` "Recently updated"; `hub.sortName` "A–Z";
      `hub.sourcesWith` "Sources with {category}".
- [x] Run them and see them pass; `pnpm check`.
- [x] Commit: `feat(web): a category is one list, sorted by most sources, recency or name`, then run `pnpm plan:status`.

**As built.** The order and the page are the path's (ADR 0048, amended 2026-12-24 after review), and `CategoryFront`
lost `recent` and gained `total`. A page past the end is a 404. "Recently updated" puts an app dated after the last
index run with the undated ones, in search too, and A–Z ignores capitals. An only hero card is as wide as the page, with
its words beside its pictures. The count is beside the sort, and on a phone a screen reader alone hears it.

**Left open.** A–Z folds the capitals of ASCII letters alone, because that is what SQLite does, so "Écran" stands after
"Zsign". No name in the catalogue began with an accented Latin letter on 2026-12-24. A folded sort column, written by
the index run, is the fix when one does.

### Task 49: the sources directory and the source page

**Amended on 2026-12-24.** Built after Task 50, which made the parts both pages share: `HealthLine`, `lastReachedAt`,
`CopyLinkButton` and the ribbon. The directory's second group is "More sources" and not "Community", because nearly all
of the sources in it are unverified. A card says "Featured by" only where the publisher chose the app.

**Files.**

- Create: `apps/web/components/storefront/source-row.tsx` and its story.
- Modify:
  - `packages/db/src/repository/sources.ts` (`directory` finds by words and can put the official ones first)
  - `packages/constants/src/catalog.ts` (`SourceView.subtitle` and `sensitive`)
  - `apps/web/data/db/hub.ts`, `apps/web/data/types.ts`
  - `apps/web/modules/hub/directory-params.ts`, `directory-filter.tsx` and `directory-results.tsx`
  - `apps/web/modules/storefront/source-detail.tsx`
  - `apps/web/app/[locale]/[store]/(hub)/sources/page.tsx` and `sources/[slug]/page.tsx`
- Test: `packages/db/__tests__/repository/sources.test.ts`, `apps/web/__tests__/app/sources/directory.test.tsx` and
  `source.test.tsx`, `apps/web/__tests__/components/storefront/source-row.test.tsx`, and
  `apps/web/__e2e-tests__/storefront.spec.ts`

**Interfaces.**

- Produces:
  - `DirectoryQuery.query` and `isTiered`, and the address `/sources?trust=&q=&page=`.
  - `SourceRow`, whose Add is beside its link and never in it.

- [x] Failing tests, then the directory: how many sources there are, a search that is a form before the page is ready,
      the five trust filters as a segmented control, the official ones in a group of their own, a row or a card for each
      with its own Add, a way to submit one that is not listed, and the health of them all.
- [x] Failing tests, then the source page: the header with whose source it is, Add and Copy link; the ribbon; its
      labels; the health line; one featured card; nine apps; news; about; Information with who runs it; Report.
- [x] Run them and see them pass; the story; the end-to-end tests in both browsers; `pnpm check`.
- [x] Commit: `feat(web): the source page in the new header, and a quiet line when a source stops answering`, then run
      `pnpm plan:status`.

### Task 50: the app page, and version history as a dialog or a pushed page

**Amended on 2026-12-24.** An intercepting route cannot open the dialog here: Next matches an interception against the
address as it was sent, before our rewrites add the store to it, so it never fires. "Version History" is a real link to
the real page instead, followed on a phone and an iPad and by any modified press, and on a desktop a plain press opens
the dialog in place, with the list from `GET /api/versions`.

**Reviewed on 2026-12-24.** The header's Get is for whatever any copy installs with (`modules/hub/canonical-target.ts`),
because the recommended copy alone may be of no known kind, and the other copies come in the order that recommends one.
A screenshot of no known size is a phone's until it comes; the sizes themselves are milestone 8's (redesign doc §12).

**Files.**

- Create:
  - `apps/web/app/api/versions/route.ts`
  - `apps/web/components/storefront/versions-overlay.tsx` and `health-line.tsx`, and their stories
  - `apps/web/components/storefront/copy-link-button.tsx`, in place of `share-button.tsx`
  - `apps/web/modules/storefront/version-history.tsx`, `trust-words.ts`
- Modify:
  - `packages/db/src/repository/sources.ts` (`lastReachedAt`, which Task 49 uses as well)
  - `apps/web/modules/storefront/app-detail.tsx`, `version-list.tsx` and `get-actions.tsx`
  - `apps/web/app/[locale]/[store]/(hub)/apps/[bundleId]/page.tsx` and
    `apps/web/app/[locale]/[store]/(hub)/sources/[slug]/apps/[bundleId]/page.tsx`, and both `versions/page.tsx`
  - `apps/web/components/storefront/`: `ribbon`, `screenshots`, `lightbox`, `whats-new`, `available-from`, `info-grid`
- Test: the same names under `apps/web/__tests__/`, and `apps/web/__e2e-tests__/storefront.spec.ts`

**Interfaces.**

- Consumes:
  - Task 22's `AppView.labels`, with `labelWordsOf`.
  - `GetButton` (Task 40).
  - Task 35's `useDeviceClass`.
  - Task 35's dialog.
- Produces:
  - `VersionsOverlay(props: { open; onOpenChange; title; description; closeLabel; opener; children })`, the dialog.
  - `VersionHistory(props: { href; section; app; sourceSlug?; description })`, the link that opens it on a desktop.
  - `HealthLine(props: { health; line })`, where `line` is the whole sentence. It renders nothing when healthy.

- [x] A failing test, then the fix: a landscape screenshot is asked for at the width it is drawn at. `screenshots.tsx`
      asks for 256 px whatever the shape, so wide ones are soft on every screen.
- [x] A failing test first: a mature app's screenshots, in the strip and in the lightbox, are blurred by `Sensitive`
      until the reader reveals them. They never were (found on 2026-12-23; spec §7.8 blurs "icon, screenshots and
      artwork").
- [x] Failing tests, then the page, in order: the header with the source and its trust mark, the developer, Get with
      what it opens beside it, and Copy link; the ribbon; the labels of the recommended copy on a line of their own; the
      Notices line; the health line when the recommended source is not healthy; Preview; What's New with Version History
      beside About; Available from; Information; More from; the Report link.
- [x] Failing tests, then the dialog. The full page still renders on a hard load.
- [x] E2e `storefront.spec.ts`:
  - "on a desktop, Version History opens a dialog over the app page and Escape returns to it".
  - "on a phone it pushes a page with a back button".
- [x] Run them and see them pass; the stories; `pnpm check`.
- [x] Commit: `feat(web): the product page in the new header, version history as a dialog or a pushed page`, then run
      `pnpm plan:status`.

### Task 51: the Search tab, and an empty search that helps

**Files.**

- Create:
  - `apps/web/app/[locale]/(hub)/search/page.tsx`
  - `apps/web/modules/hub/search-tab.tsx`
  - `apps/web/modules/hub/recent-searches.tsx`
- Modify:
  - `apps/web/modules/hub/search-results.tsx` (the empty state)
  - `apps/web/data/hub-types.ts` (`SearchQuery.match?: 'fuzzy'`)
  - `apps/web/data/db/hub.ts` (`searchOf`)
  - `apps/web/hooks/use-preference.ts` (the `recentSearches` key)
  - the `hub` messages
- Test:
  - `apps/web/__tests__/app/search.test.tsx`
  - `apps/web/__tests__/modules/hub/recent-searches.test.tsx`
  - `apps/web/__tests__/app/apps/browse.test.tsx`
  - `apps/web/__e2e-tests__/browse.spec.ts`

**Interfaces.**

- Produces:
  - The route `/search`, the phone tab bar's search button target for Task 25.
  - `RecentSearches(props: { label: string; clearLabel: string })`, which keeps at most 6 recent searches in
    `usePreference('recentSearches')`.

- [x] Failing tests:
  - `search.test.tsx`: "`/search` is a large title, a glass search field that submits to `/apps?q=`, Recent, Discover
    (the five names carried by the most sources, as suggested searches) and the category tiles at or above
    `CATEGORY_MINIMUM_APPS`". axe clean.
  - `recent-searches.test.tsx`: "a submitted query is remembered first, duplicates collapse, the seventh pushes out the
    oldest, Clear empties it".
  - `browse.test.tsx`: "a search with no results says `No results for “minecraft”` and
    `No source we know lists it. Check the spelling, or try a category.`, shows two closest matches (`match: 'fuzzy'`)
    and links Suggest a source to `/sources?submit=true`".
- [x] Run them and see them fail.
- [x] The Search tab is a server page.
  - Discover reads `hub().shelves(store)`'s popular shelf.
  - Recents is a client island.
  - `searchOf` passes `match: 'fuzzy'` through to `catalog.search`.
  - Results stay at `/apps?q=`.
- [x] Messages:
  - `hub.searchTitle` "Search"; `hub.recent` "Recent"; `hub.clearRecent` "Clear"; `hub.discover` "Discover";
  - `hub.noResultsFor` "No results for “{query}”";
  - `hub.noResultsBody` "No source we know lists it. Check the spelling, or try a category.";
  - `hub.closestMatches` "Closest matches"; `hub.suggestSource` "Suggest a source".

  These replace `searchEmptyTitle` and `searchEmptyBody` where the search had a query.

- [x] E2e `browse.spec.ts`: "the phone's Search button opens the Search tab, and a recent search returns".
- [x] Run them and see them pass; `pnpm check`.
- [x] Commit: `feat(web): a Search tab, and an empty search that offers what is closest`, then run `pnpm plan:status`.

**Built, 2026-12-24.** Where it differs from the text above:

- The words are "Nothing for “…”" and "Submit a source", as the approved pictures and the rest of the site have them.
- Discover is up to four searches from a short constant, `modules/hub/discover.ts`, and only those that find something
  in the reader's store. Five app names were links to five apps, and not searches.
- There is no `match: 'fuzzy'`. The search already fell back to near names; it now says so (`loose`), and the page
  offers the two closest instead of calling them results. `/api/v1/search` finds what it found before and says the same.
- A search finds sources by name as well, `sources` and `sourcesTotal` in the answer, with All, Apps and Sources over
  the results where there are both.
- Recent searches are kept under the key `recent-searches`. A phone and an iPad have the field over the results too.

### Task 52: How installing works, and About on its layout

**As built (2026-12-24).** The pages live under `app/[locale]/[store]/`. The facts about the stores are the projects'
own of that day: AltStore PAL is also in Brazil, and AltStore Classic needs a computer to set it up and, since 2.3, not
afterwards. About is translated whole, so `locale.spec.ts` proves the fallback on the submit form instead. The picker
has its line to the guide only where the title's pill opens it (amendment 39).

**Files.**

- Create:
  - `apps/web/app/[locale]/(hub)/guide/page.tsx`
  - `apps/web/modules/hub/guide.tsx`
- Modify:
  - `apps/web/app/[locale]/(hub)/about/page.tsx`
  - `apps/web/app/sitemap.ts`
  - the messages (a new `guide` namespace)
- Test:
  - `apps/web/__tests__/app/guide.test.tsx`
  - `apps/web/__tests__/app/about.test.tsx`
  - `apps/web/__tests__/app/sitemap.test.ts`

**Interfaces.**

- Consumes: Task 9's `LogoMark`; Task 29's `StorePicker`; Task 15's store names and one-liners.
- Produces: the route `/guide`; `GuideSection(props: { title: string; children: ReactNode })`, which About also uses.

- [x] The sidebar's foot gets "How installing works" above Settings, on a desktop and in the iPad's panel, and the store
      picker's last line links to it, as approved.
- [x] Failing tests:
  - `guide.test.tsx`: "the guide is, in order:
    - the mark;
    - three steps: Pick the app that installs (the five stores, each with its one line), Add the source, Get the app;
    - What's a source?;
    - the four trust levels in plain words;
    - Choose your store, which opens the store picker".

    The Classic step says to update to AltStore Classic 2.2 or later (§7.2). axe clean.

  - `about.test.tsx`: "About is set in `GuideSection`s".
  - `sitemap.test.ts`: "the sitemap lists `/guide`".
- [x] Run them and see them fail.
- [x] The guide is static: no catalogue read. Its copy is all in the `guide` namespace.
- [x] Messages: the `guide` namespace in en-GB, with the words above, the canvas's step copy, and one line per store
      ("Adds the source, then installs" for AltStore and SideStore; "Installs with your own certificate" for Feather;
      "Runs apps inside itself, without app extensions" for LiveContainer); then de.
- [x] Run them and see them pass; `pnpm check`.
- [x] Commit: `feat(web): how installing works, for a reader who has never sideloaded`, then run `pnpm plan:status`.

### Task 53: source health

**As built (2026-12-24).** A page is kept until the next deployment, so it says "Checked 23 December 2026 at 20:45 UTC"
where the tests below say "12 minutes ago". It names other people's sources in public, so these things differ from the
text below, each because the text claimed more than was seen:

- The third column is "Last read", with the date of the newest fetch that worked, or "Not read yet". Most of the failing
  sources were never read, and none was watched on the day it stopped.
- `gone` is "The source's address couldn't be found." and `unreadable` "What the address sent doesn't read as an
  AltStore source.": the first does not know that the address is gone for good, nor the second that it was ever a
  source.
- A source no run has asked yet is counted in the total and is not listed as failing. "Every source could be read" is
  said only when all of them were; otherwise it is "No source failed at the last check". It is the section's heading
  then, and there is no table.
- The heading, the tile and the table say "Couldn't be read" and not "Not responding": most of the sources listed did
  answer, with an error or with something that is no feed.
- `too-large:` is `unknown` and not `unreadable`: such a feed is refused for its size and nobody looked at it.

`lastReachedAt` was Task 49's, which is not built. The repository has `sources.withLastReached`, one query for all of
them, which stops at each source's newest fetch that worked. It counts `unchanged` as well as `ok`: a feed that has not
changed was read. Task 49's own query has to do the same.

**Files.**

- Create:
  - `apps/web/app/[locale]/(hub)/status/page.tsx`
  - `apps/web/modules/hub/health-reasons.ts`
- Modify:
  - `apps/web/data/hub-types.ts` (`HealthReport`, `HubRepository.health`)
  - `apps/web/data/db/hub.ts`
  - `apps/web/data/hub.ts`
  - `apps/web/app/sitemap.ts`
  - the messages (a new `status` namespace)
- Test:
  - `apps/web/__tests__/modules/hub/health-reasons.test.ts`
  - `apps/web/__tests__/app/status.test.tsx`
  - `apps/web/__tests__/data/db/hub.test.ts`

**Interfaces.**

- Produces:
  - `HealthReport { checkedAt: string | null; total: number; working: number; failing: readonly { source: SourceView; since: string | null; reason: HealthReason }[] }`.
  - `HubRepository.health(): Promise<HealthReport>`.
  - `reasonOf(error: string | null): HealthReason`, where
    `HealthReason = 'slow' | 'gone' | 'refused' | 'server' | 'unreadable' | 'unknown'`.

- [x] Failing tests:
  - `health-reasons.test.ts` maps each stored prefix:
    - `timeout:` → `slow`;
    - `dns:` → `gone`;
    - `not-https:`, `refused-address:` and `too-many-redirects:` → `refused`;
    - `http-error:` → `server`;
    - `too-large:` and each of `FEED_ERROR_REASONS` → `unreadable`;
    - `network:`, `unexpected:` and `null` → `unknown`.
  - `hub.test.ts`: "`health` counts listed sources, working = status `ok`; failing lists the rest, newest failure first,
    with `since` from `lastReachedAt`".
  - `status.test.tsx`: "Source health shows `Checked 12 minutes ago`, three tiles (Sources, Working, Not responding) and
    a table: source, Not responding since, What happened, in words, never the stored error". axe clean.
- [x] Run them and see them fail.
- [x] `health` reads `sources` (listed, not blocked) and `sources.lastReachedAt`. The page formats the check with
      `relativeTime` against the snapshot's read time, never `Date.now()`.
- [x] Messages: the `status` namespace, with one sentence per reason:
  - `slow` "The source took too long to answer."
  - `gone` "The source's address no longer exists."
  - `refused` "The address isn't one AltShelf will read."
  - `server` "The source's server answered with an error."
  - `unreadable` "The source no longer reads as an AltStore source."
  - `unknown` "The source couldn't be read."
- [x] Run them and see them pass; `pnpm check`.
- [x] Commit: `feat(web): a page that says which sources are not answering, in plain words`, then run
      `pnpm plan:status`.

### Task 54: not found, errors, and the news pages

**Files.**

- Create:
  - `apps/web/app/[locale]/not-found.tsx`
  - `apps/web/app/[locale]/[...rest]/page.tsx`, next-intl's catch-all that calls `notFound()`
  - `apps/web/modules/hub/closest-matches.tsx`
- Modify:
  - `apps/web/app/[locale]/[store]/error.tsx` and `apps/web/app/[locale]/[store]/(hub)/sources/[slug]/error.tsx`
  - `apps/web/app/[locale]/(hub)/news/page.tsx` and `apps/web/app/[locale]/(hub)/sources/[slug]/news/page.tsx`
  - `apps/web/app/sitemap.ts` (`/status`)
  - the `hub` messages
- Test:
  - `apps/web/__tests__/app/not-found.test.tsx`
  - `apps/web/__tests__/app/error.test.tsx`
  - `apps/web/__tests__/app/news.test.tsx` and `apps/web/__tests__/app/sources/news.test.tsx`
  - `apps/web/__tests__/app/sitemap.test.ts`

**Interfaces.**

- Produces: `ClosestMatches(props: { label: string })`, a client island.
  - It reads the last segment of `usePathname()` and asks `/api/v1/search?q=…&limit=2`.
  - It shows two lockups with their Get, or nothing.
  - Its loading state is allowed, because a pathname is request-shaped (§3).

- [x] A failing test first: a news item's picture is blurred by `Sensitive` when its source or its app is mature, in the
      list and on its own page. It never was (found on 2026-12-23).
- [x] Failing tests:
  - `not-found.test.tsx`: "an unknown address shows the mark, `This page isn't on the shelf`, closest matches for its
    last segment, and Today and Search buttons". axe clean.
  - `error.test.tsx`: "an error shows the mark, one plain sentence and Try again, which calls `retry` (it asks the
    server; `reset` only draws the failed answer again)".
  - `news.test.tsx`: "`/news` is the See All template with news cards: back, large title, then cards newest first".
  - `sitemap.test.ts`: "the sitemap lists `/games`, `/guide` and `/status`".
- [x] Run them and see them fail.
- [x] `not-found.tsx` follows next-intl's documented not-found setup for a `[locale]` segment (the catch-all, plus
      `setRequestLocale` where the docs call for it). It renders inside `HubChrome`.
- [x] Messages: `hub.notFoundTitle` "This page isn't on the shelf"; `hub.notFoundBody` "It may have moved, or the source
      that listed it took it down."; `hub.goSearch` "Search".
- [x] Run them and see them pass; `pnpm check`.
- [x] Commit: `feat(web): a 404 that offers what is closest, plain errors, news as a list`, then run `pnpm plan:status`.

### Task 54a: a share image for every page

Home, app and source pages have one today. Every other page is shared without a picture.

**Files.**

- Modify: `apps/web/modules/hub/og-card.ts`, `apps/web/modules/hub/og-image.ts` (if the card needs an image fetched),
  and the three `opengraph-image.tsx` files.
- Create: an `opengraph-image.tsx` beside every other page that can be shared: Apps, Games, a category, the sources
  directory, a source's apps and news, News, version history, How installing works, Source health and About.
- Test: `apps/web/__tests__/modules/hub/og-card.test.ts`, `apps/web/__tests__/conventions/share-images.test.ts`
  (create), `apps/web/__e2e-tests__/head.spec.ts`.

**Interfaces.** `ogCard(props: OgCard)` takes one of four shapes: `app` (icon, name, subtitle, source, category),
`source` (icon, name, trust, up to five of its apps' icons), `list` (title, count, up to eight icons) and `page` (title,
one line). All are 1200 × 630, carry the mark and "AltShelf", and sit on the publisher's colour or the ink ground of
Task 10.

- [x] Failing tests:
  - the title, the subtitle and the site name are each on a line of their own. Today they run together, because the card
    never sets `display: 'flex'`;
  - each shape puts its words and pictures on the card, white words on a ground that reaches AA against them;
  - an icon comes through the site's own image route, at a bounded size, and one that does not load leaves the initial
    tile, never a failed card. The renderer fetches no address that is not in `IMAGE_PATTERNS`;
  - an app labelled Mature gets the `page` shape, with no artwork;
  - `share-images.test.ts`: every `page.tsx` that is not `noindex` has an `opengraph-image.tsx` in its segment, so a new
    page cannot be shared blank;
  - `head.spec.ts`: on each page type `og:image`, its `alt`, width and height, `og:title`, `og:description`, `og:url`,
    `og:site_name` and `twitter:card=summary_large_image` are there, and the image answers 200 as a PNG under 300 KB.
- [x] Implement. The images are cached at the edge by Task 16d's rule.
- [x] Look at one card of each shape at full size, and at the 300 px width a chat shows it at.
- [x] Commit `feat(web): every page has a share image of its own`; `pnpm plan:status`.

### Task 54b: what a search engine reads

**Files.**

- Create: `apps/web/modules/seo/structured-data.ts`, `apps/web/components/json-ld.tsx`.
- Modify: `apps/web/modules/storefront/metadata.ts`, `apps/web/app/sitemap.ts`, `apps/web/app/robots.ts`,
  `apps/web/i18n/routing.ts` and every page's `generateMetadata`.
- Test: `apps/web/__tests__/modules/seo/structured-data.test.ts`, `apps/web/__tests__/app/sitemap.test.ts`,
  `apps/web/__tests__/conventions/page-metadata.test.ts` (create), `apps/web/__e2e-tests__/head.spec.ts`.

**Interfaces.** `structured-data.ts` exports one pure function per type: `webSite()`, `organization()`,
`softwareApplication(app)`, `collection(list)` and `breadcrumbs(trail)`. `JsonLd({ data })` writes one
`<script type="application/ld+json">` with `<` escaped, because names and descriptions are publishers' text.

- [x] (2026-12-24, seen in a copy of production.) A bundle identifier is read without the spaces around it: one source
      lists 54 apps whose ids differ from the real one by a leading or trailing space, so each has a page and an address
      of its own. A failing test in `packages/core` first, and a changeset. The first copy wins, as for any duplicate.
- [x] Failing tests:
  - Today carries `WebSite` with its `SearchAction` on `/search?q=`, and `Organization` with the icon;
  - an app page carries `SoftwareApplication`: name, description, image, `operatingSystem`, `applicationCategory`,
    `softwareVersion`, `dateModified`, `author`, `offers` at price 0 and its canonical address. It carries **no rating
    and no review**: AltShelf has none, and never invents one. An app that needs a Patreon pledge has no `offers`;
  - a source, a category, Games, Apps and a source's apps carry `CollectionPage` with an `ItemList`; everything below
    the root carries `BreadcrumbList`;
  - `</script>` in a publisher's description cannot end the element;
  - `page-metadata.test.ts`: every page has a title of its own, a description, and a canonical; Search with a query,
    `/offline` and Settings are `noindex`; a page for an app or source that does not exist answers 404 with no
    canonical;
  - the sitemap gains `/games`, `/guide`, `/status` and the categories, gives each app and source the date it last
    changed, and splits into files below 50,000 entries in place of stopping at 5,000 (it drops most apps today);
  - a locale is offered to search engines only when its catalogue is complete. German translates the navigation alone,
    so its pages keep the English page as their canonical and nothing announces them as a German version. The `Link`
    header next-intl sends follows the same rule.
- [x] Implement, against Google's and schema.org's current documentation, not from memory.
- [ ] Run the preview's pages through the schema.org validator and Lighthouse's SEO audits. Record the results here.
      Owed: there is no preview yet. Every type and property was checked against schema.org's published vocabulary on
      2026-12-24, over one page of each kind, with nothing wrong.
- [x] Commit `feat(web): structured data, a complete sitemap, and a rule for every page's metadata`; `pnpm plan:status`.

Decided while building (2026-12-24):

- `SearchAction` points at `/apps?q=`, where results are. Google stopped drawing a search field for it in November 2024;
  it does no harm, and other readers of the vocabulary use it.
- An app never gets Google's own kind of result for software, which asks for a rating. AltShelf has none.
- Mature apps and sources stay in search engines and in the sitemap, with `<meta name="rating" content="adult">` on each
  of their pages, which is what Google's SafeSearch guidance asks for. Their icons are left out of the structured data.
- A page in a language whose catalogue is not whole has the English page's address. `i18n/offered.ts` compares the
  catalogues, so German is announced on the day it is whole.
- `/sitemap.xml` is an index. Its files are at the root (`/sitemap-pages.xml`, `/sitemap-apps-1.xml`), because one in a
  folder speaks only for that folder. A page added without a line in `app/sitemaps/sitemap.ts` fails `sitemap.test.ts`.
- `dateModified` and not `datePublished`: the date is the newest version's, and no feed says when an app first came out.
- From page 2 a list in any order but its main one is `noindex`: it is the same apps again. A source with no apps is not
  in the sitemap.

### Task 55: Phase I gate

**Files.** Modify `apps/web/__e2e-tests__/storefront.spec.ts`, `apps/web/__e2e-tests__/browse.spec.ts` and
`apps/web/__e2e-tests__/layout.spec.ts`.

- [ ] E2e: every new route (`/games`, `/search`, `/guide`, `/status`, and an unknown address) fits each of
      `DEVICE_CLASSES` (390×844 touch, 1180×820 touch, 1440×900 mouse) in both schemes, with no horizontal scroll,
      extending the "fits every width" loop.
- [ ] `pnpm check`, `pnpm test`, `pnpm e2e`.
- [ ] Captures of Today, Apps, Games, a category, Sources, a source, an app, version history, Search, empty search, the
      guide, status and 404 at the three device classes in both schemes. Read each against its board in the canvas, and
      §7.6's rules against the snapshot's real Today.
- [ ] Commit: `test(web): Phase I gate — every page, every device class, both schemes`, then run `pnpm plan:status`.

---

# Phase J — the PWA

### Task 56: Add to Home Screen

**As built (2026-12-24).**

- Which steps there are depends on the browser, so `installPathOf` takes `hasGuide` in place of `isIos`, and
  `installGuideOf` reads the browser's name: an iPhone's Safari from 27 and on 26 (Share is in the menu beside the
  address), an iPad's and Chrome's on both (Share is in the bar), and a Mac's Safari ("Add to Dock", from macOS 14).
  Apple's User Guides for iOS and iPadOS 26 and 27, its article 104996 and Google's "Use web apps" say so. No other
  browser on iOS documents a way, so none is offered there. The steps are four, not three: the share sheet folds "Add to
  Home Screen" under "View More".
- "Zum Home-Bildschirm" is what a German iPhone and Apple's iPad guide say. Apple's iPhone guide has "Zu Home-Bildschirm
  hinzufügen", which is not on the screen (iOS 26.0's own strings).
- A visit is thirty minutes away from Today and not a session: two tabs are one visit, and Safari keeps a tab for weeks.
- `InstallRow` and `InstallOffer` are one component, `Install`, with `isOffered` on Today. It is loaded once the page is
  idle, and the sheet when it is opened. The sheet shows the site's own icon in place of the bare mark.
- It gives way to anything open, a Get on its way, a toast, a field in use and a page behind another app
  (`modules/shell/quiet.ts`), and is then made on a later visit to Today. Opening it from the row counts as the offer.

**Files.**

- Create:
  - `packages/ui/src/hooks/use-install-prompt.ts` (from the registry);
  - `apps/web/modules/shell/install-offer.ts`;
  - `apps/web/components/storefront/install-sheet.tsx`;
  - `apps/web/components/storefront/install-offer.tsx`;
  - `apps/web/stories/storefront/install-sheet.stories.tsx`.
- Modify:
  - `apps/web/app/[locale]/(hub)/page.tsx` (the Today row);
  - the guide page from Task 52 (`apps/web/app/[locale]/(hub)/guide/page.tsx`);
  - `apps/web/messages/en-GB.json` and `apps/web/messages/de.json` (a new `pwa` namespace).
- Test:
  - `apps/web/__tests__/modules/shell/install-offer.test.ts`;
  - `apps/web/__tests__/components/storefront/install-sheet.test.tsx`.

**Interfaces.**

- Consumes `ResponsiveDialog` (`packages/ui/src/components/responsive-dialog.tsx`), `LogoMark` (Task 9) and
  `usePreference(key, fallback)` (`apps/web/hooks/use-preference.ts`).
- Produces:
  - `type InstallPath = 'prompt' | 'instructions' | 'none'`.
  - `installPathOf(input: { canInstall: boolean; isIos: boolean; standalone: boolean }): InstallPath`.
  - `shouldOfferInstall(input: { visits: number; offer: 'pending' | 'shown'; path: InstallPath }): boolean`.
  - `INSTALL_OFFER_AFTER_VISITS = 2`.
  - `InstallSheet(props: { open: boolean; onOpenChange: (open: boolean) => void; path: InstallPath; words: InstallWords })`.
  - `InstallRow(props: { words: InstallWords })`, for Today and the guide.
  - `InstallOffer(props: { words: InstallWords })`, mounted once on Today.

- [x] Write the hook, `packages/ui/src/hooks/use-install-prompt.ts`, on `beforeinstallprompt` and `appinstalled`, test
      first. It is ours and not the outside registry's (2026-12-24). It exports `listenForInstallPrompt()`, which the
      first page of a visit calls because the browser says it once, and
      `useInstallPrompt(): { canInstall: boolean; isInstalled: boolean; promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> }`.
- [x] Failing test, `install-offer.test.ts`:

```ts
describe('installPathOf', () => {
  it('never offers inside the installed app', () =>
    expect(installPathOf({ canInstall: true, isIos: false, standalone: true })).toBe('none'))
  it('replays the browser prompt where one exists', () =>
    expect(installPathOf({ canInstall: true, isIos: false, standalone: false })).toBe('prompt'))
  it('writes the steps on iOS, which has no prompt', () =>
    expect(installPathOf({ canInstall: false, isIos: true, standalone: false })).toBe('instructions'))
  it('stays quiet where neither exists', () =>
    expect(installPathOf({ canInstall: false, isIos: false, standalone: false })).toBe('none'))
})
describe('shouldOfferInstall', () => {
  it('never offers on a first visit', () =>
    expect(shouldOfferInstall({ visits: 1, offer: 'pending', path: 'instructions' })).toBe(false))
  it('offers once, from the second visit', () =>
    expect(shouldOfferInstall({ visits: 2, offer: 'pending', path: 'instructions' })).toBe(true))
  it('never offers twice', () => expect(shouldOfferInstall({ visits: 9, offer: 'shown', path: 'prompt' })).toBe(false))
  it('never offers what the device cannot do', () =>
    expect(shouldOfferInstall({ visits: 9, offer: 'pending', path: 'none' })).toBe(false))
})
```

- [x] Run it and see it fail: `pnpm --filter @altshelf/web test __tests__/modules/shell/install-offer.test.ts`.
- [x] Write `apps/web/modules/shell/install-offer.ts` with the two pure functions and the constant.
- [x] Failing test, `install-sheet.test.tsx`:
  - With `path: 'instructions'`, it renders the mark, the title from `words.title`, and three ordered steps in this
    order: `words.stepShare`, `words.stepAdd`, `words.stepConfirm`.
  - With `path: 'prompt'`, it renders one primary button, `words.install`, which calls `promptInstall` once.
  - "Not now" closes it and sets the preference `install-offer` to `'shown'`.
  - axe reports no violations.
- [x] Run it and see it fail.
- [x] Implement `InstallSheet` on `ResponsiveDialog`. Detect platform once on the client (`isIos` from
      `navigator.userAgent`/`maxTouchPoints`; `standalone` from `matchMedia('(display-mode: standalone)')` or
      `navigator.standalone`).
  - `InstallRow`: a quiet row ("Add AltShelf to your Home Screen") that opens the sheet, and renders nothing when the
    path is `'none'`.
  - `InstallOffer`: counts visits as distinct sessions (a `sessionStorage` marker that increments the `install-visits`
    preference once per session), opens the sheet once when `shouldOfferInstall` says so, then writes `'shown'`.
- [x] Run both tests and see them pass.
- [x] Add the `pwa` messages in `en-GB` and `de`: `title`, `lede`, `stepShare`, `stepAdd`, `stepConfirm`, `install`,
      `notNow`, `row`. The English copy: - title: "Put AltShelf on your Home Screen" - lede: "It opens like an app and
      keeps the pages you've seen for when you're offline." - steps: "Tap Share", "Choose Add to Home Screen", "Tap
      Add" - row: "Add AltShelf to your Home Screen"
- [x] Mount `InstallRow` on Today (after the News section) and in the guide, and `InstallOffer` once on Today. Add a
      story for the sheet in both paths and both schemes, with three viewports.
- [x] `pnpm check`, then commit: `feat(web): offer Add to Home Screen once, never on a first visit`. Run
      `pnpm plan:status`.

### Task 57: the service worker

**Files.**

- Modify:
  - `pnpm-workspace.yaml` (catalog: `@serwist/turbopack`, `serwist` and `esbuild` at the current releases, each older
    than `minimumReleaseAge`; `esbuild` is already allowed to build);
  - `apps/web/package.json`;
  - `apps/web/next.config.ts`;
  - `apps/web/app/[locale]/layout.tsx`;
  - `apps/web/app/sitemap.ts` (leave `/offline` out);
  - `apps/web/playwright.config.ts`.
- Create:
  - `apps/web/app/sw.ts`;
  - `apps/web/app/serwist/[path]/route.ts`;
  - `apps/web/app/[locale]/(hub)/offline/page.tsx`;
  - `apps/web/__e2e-tests__/pwa.spec.ts`.
- Test:
  - `apps/web/__tests__/conventions/service-worker.test.ts`;
  - `apps/web/__tests__/proxy.test.ts` (extend).

**Interfaces.**

- Produces:
  - the worker at `/serwist/sw.js`, scope `/`;
  - the fallback page at `/offline` (and `/de/offline`);
  - `OFFLINE_PATHS: readonly string[]`, exported from `app/serwist/[path]/route.ts`, so the test can read it.

- [x] Failing conventions test, `service-worker.test.ts`:
  - `OFFLINE_PATHS` holds `/offline` for the default locale and `/<locale>/offline` for every other locale in
    `routing.locales`.
  - `app/sw.ts` registers a fallback whose matcher accepts `request.destination === 'document'` and serves `/offline`.
  - The sitemap does not list `/offline`.
- [x] Extend `proxy.test.ts`: `/serwist/sw.js` does **not** match `config.matcher`, and `/offline` does.
- [x] Run them and see them fail.
- [x] Add the catalog entries and the dependencies. In `next.config.ts`, use
      `export default withBotId(withNextIntl(withSerwist(nextConfig)))`.
- [x] Write the worker and its route:
  - `app/serwist/[path]/route.ts` follows Serwist's Turbopack route with
    `createSerwistRoute({ swSrc: 'app/sw.ts', useNativeEsbuild: true, additionalPrecacheEntries: OFFLINE_PATHS.map((url) => ({ url, revision })) })`.
    `revision` is `process.env.VERCEL_GIT_COMMIT_SHA`, falling back to `git rev-parse HEAD`.
  - `app/sw.ts` creates `Serwist` with `precacheEntries: self.__SW_MANIFEST`, `skipWaiting`, `clientsClaim`,
    `navigationPreload`, `runtimeCaching: defaultCache` (from `@serwist/turbopack/worker`), and the document fallback to
    `/offline`.
- [x] Write `/offline`: the mark (`LogoMark`, Task 9), "You're offline", "The pages you've opened are still here.", and
      a link to Today. `metadata.robots` is `{ index: false }`. Words go in the `pwa` namespace (`offlineTitle`,
      `offlineBody`, `offlineToday`) in both catalogues.
- [x] Register the worker in `app/[locale]/layout.tsx`: wrap `{props.children}` in
      `<SerwistProvider swUrl='/serwist/sw.js' disable={process.env.NODE_ENV !== 'production'} reloadOnOnline={false}>`.
      `cacheOnNavigation` keeps its default (on), which caches each client-side navigation's page. `reloadOnOnline` is
      off because the banner (Task 58) owns coming back online.
- [x] Set `use: { serviceWorkers: 'block' }` in `playwright.config.ts`, so every existing spec stays deterministic.
- [x] Write `pwa.spec.ts`, which uses `test.use({ serviceWorkers: 'allow' })` and runs in Chromium only:
  - After loading `/`, `navigator.serviceWorker.controller` is set (reload once), and the registration's scope is the
    origin plus `/`.
  - Visit `/apps/com.rileytestut.Delta`, then `context.setOffline(true)`. Reloading it renders its heading "Delta".
  - Opening `/sources/stix/news`, which was never visited, renders the offline page's heading.
- [x] Run `pnpm --filter @altshelf/web test __tests__/conventions/service-worker.test.ts __tests__/proxy.test.ts`, then
      `pnpm --filter @altshelf/web build && pnpm e2e pwa.spec.ts`, and see them pass.
- [x] `pnpm check`, then commit: `feat(web): a service worker keeps what a reader has seen, with an offline page`. Run
      `pnpm plan:status`.

**Built, 2026-12-24.** Where the code differs from the steps above, and why:

- **Not `defaultCache`.** It keeps `/api/`, other origins' files and the router's requests, and it sees a document only
  by a header that a navigation does not send. `app/sw.ts` lists its own caches, with their bounds.
- **One store at a time.** The address is the same for every store, and the worker reads no cookie. `useStore` tells the
  worker of a switch before it asks for the page. The worker drops every kept page, and does not keep an answer to a
  request from before the switch.
- **The router's requests are not kept.** Each depends on the page it came from and can carry an error in a 200. Without
  an answer the router opens the document, which is kept. After three seconds of silence it is told to, if the page is
  there.
- **A kept page is whole or not shown.** It is kept with the scripts and styles it names, under their names without the
  deployment's, and the offline page stands in for one that lacks any.
- **`cacheOnNavigation` is off.** It asks for a page at every change of the address, so once per letter of a search, and
  it misses the first page of a first visit. `KeepPage` asks once for each page and each store.
- **`OFFLINE_PATHS`** is in `lib/offline-paths.ts`, because the worker needs it too and cannot import the route.
- **The revision is the commit**, never the deployment: a daily deployment with the same commit installs no new worker.
- `static-params.test.ts` names the worker's route as the second that may enumerate its parameters, its own two files.
- Task 58b changes one line, `skipWaiting`, in `app/sw.ts`.

### Task 58: the offline state

**Files.**

- Modify:
  - `apps/web/modules/hub/chrome.tsx` and `apps/web/modules/storefront/chrome.tsx` (mount the banner);
  - `apps/web/components/storefront/get-flow.tsx` (Task 40: Get and Add disabled while offline);
  - `apps/web/__e2e-tests__/pwa.spec.ts`.
- Test: `apps/web/__tests__/components/storefront/get-flow.test.tsx` (extend).

**Interfaces.**

- Consumes `useOnline(): boolean` and `OfflineBanner` (Task 37), and `GetButton` (Task 40).

- [x] Failing test in `get-flow.test.tsx`:
  - With `navigator.onLine` false (mock the `online` and `offline` events), `GetButton` renders with `disabled`.
  - Its accessible name is `words.getUnavailableOffline` with the app's name, for example "Get Delta, unavailable while
    offline".
  - A tap opens nothing.
  - An `online` event re-enables it.
- [x] Run it and see it fail.
- [x] Gate `GetButton` and the source Add on `useOnline()`; the banner is already mounted by Task 37. Add
      `unavailableOffline` to both catalogues: one sentence around the button's own name, which also fits "Add this
      source anyway".
- [x] Run the test and see it pass.
- [x] Extend `pwa.spec.ts`: on the visited Delta page, `setOffline(true)` shows the banner's text, and the Get button is
      disabled. `setOffline(false)` hides the banner and re-enables Get without a reload.
- [x] `pnpm check`, then commit: `feat(web): an offline banner, and Get waits for the network`. Run `pnpm plan:status`.

### Task 58a: the manifest an installed app deserves

**Files.**

- Modify: `apps/web/app/manifest.ts`, `apps/web/app/[locale]/layout.tsx`, the raster script of Task 10.
- Create: `apps/web/public/splash/` and `apps/web/public/install/` (generated, size-guarded),
  `apps/web/app/[locale]/(hub)/share/page.tsx`.
- Test: `apps/web/__tests__/app/manifest.test.ts`, `apps/web/__tests__/app/share.test.tsx`,
  `apps/web/__e2e-tests__/pwa.spec.ts`.

- [x] Failing tests:
  - the manifest has a fixed `id` and `scope`, `lang`, `dir`, `categories`, and `launch_handler` that reuses the open
    window;
  - `shortcuts` for Search, Games and Sources, each with its icon;
  - `screenshots`, four narrow and three wide, each with a label, of the built site's own pages: this is what the
    install dialog on Android and desktop Chrome shows;
  - `share_target`: a link shared to the installed app opens `/share`, which goes to that source or app when AltShelf
    has it and offers Submit with the address filled in when it does not. It only ever reads the address: nothing is
    fetched or sent before the reader presses Submit;
  - iOS launch screens, light and dark, for every iPhone and iPad size in Task 61's list: the mark on the page's ground.
- [x] Check each member against the browsers' current support, and leave out one that nothing reads. Write down which
      members iOS ignores.
- [x] Commit `feat(web): shortcuts, install screenshots, launch screens and a share target`; `pnpm plan:status`.

Decided while building (2026-12-24):

- The pictures of the install dialog are not taken: the pages they show are still being built. The list, the script
  (`pnpm --filter @altshelf/web capture:install`) and their tests are there, and the manifest announces only pictures
  that exist. Taking them is a step of Task 62a.
- iOS reads `id`, the names, `start_url`, `scope`, `display`, `icons` and `theme_color`. It ignores `lang`, `dir`,
  `description`, `background_color`, `categories`, `launch_handler`, `shortcuts`, `screenshots` and `share_target`
  (MDN's compatibility data, 2026-12-17). No browser reads `categories`; app stores that list web apps do.
- Fifty-eight launch screens weigh 249 KB, and the links to them add 0.8 KB to a page once it is compressed. An iPhone
  on its side has none. iOS uses them only on a page that also has `apple-mobile-web-app-capable`, which Next does not
  write (measured on iOS 27.0, 2026-12-24); `LaunchScreens` has it.
- A shared link is posted to `/share`, where the service worker keeps it on the device. The page looks it up in the
  whole list of sources (`/api/source-ids`), so the server never learns which one it was. Without the worker the post
  reaches the server, which reads nothing of it and answers with the page, and that says there is no link; an installed
  app has the worker.
- No `display_override`: it would name `standalone` and the fallback `standalone` already has.

### Task 58b: a new version arrives politely

**Files.** `apps/web/app/sw.ts`, `apps/web/modules/shell/app-update.tsx` (create), the toast of Task 35, the `pwa`
messages in both catalogues; tests beside each, and `pwa.spec.ts`.

- [x] Failing tests:
  - when a new service worker is waiting, a toast says "AltShelf has been updated" with "Reload". It never reloads by
    itself and never interrupts an open sheet;
  - a tab that ignores it keeps working, because its files stay available until the next deployment but one (the
    deployment's identity, ADR 0044);
  - a cached page is never older than its deployment once the network is back.
- [x] The kept page's half of coming back online, left here by Task 57's review (2026-12-24). The offline page reloads
      by itself on `online`, because there is nothing on it to lose. A kept page does not: "the banner goes, and the
      page under it, up to 30 days old, stays with nothing to say so". It is refreshed, or says that it is old.
- [x] A slow network, from the same review: "A slow network shows a kept page with nothing to say so. Where a page takes
      four seconds, `navigator.onLine` is true, so there is no banner over a page up to 30 days old. The network's
      answer is kept for the next time." Decide it here, "for example by refreshing the page".
- [x] This replaces Task 57's `skipWaiting`.
- [x] Commit `feat(web): an installed app says when it has a new version`; `pnpm plan:status`.

**As built (2026-12-24).**

- Both leftovers have one answer. The worker remembers that it showed a kept page, and the page asks it as it opens. If
  so, the page is asked for again as soon as there is a network, and the two copies are compared by the deployment that
  Next writes on each document. The same one is the same page, and nothing happens.
- A newer one takes the page's place by itself where the reader has not scrolled, pressed or typed and nothing is open.
  Otherwise a toast says "This page has been updated" with "Reload". The reload is answered with the copy that has just
  come, so a slow network is waited for once.
- A new worker is named by the commit and not by the deployment, so the daily deployment installs none. The page knows
  its own version (`ALTSHELF_REVISION`, which `next.config.ts` sets), and lets a worker of the same version in without a
  word. Only a page of an older version says so.
- "Reload" waits until the new worker has taken over and then tells every tab. A tab in which somebody is typing reloads
  when they have finished.
- An installed app is seldom opened anew, so it looks for a new version when it comes back, at most once an hour.

**After the review (2026-12-24).**

- `/share` is never kept, because it reads the shared link once. A tab that is on it waits to reload until it has gone
  on.
- "Reload" without a network waits for one and says so. A press that had no need to wait goes at once. Every other waits
  until nothing is open in it.
- A version is spoken of once. Closed is closed until the next one, in that tab.
- The worker knows a kept page by the tab it was given to and not by its address.
- The store apps' icons and the site's own are kept from the worker's installation (`lib/shell-pictures.ts`), which goes
  on without one that cannot be had.
- The notice stays at the top on a phone. UI SDK's region has one side for all its toasts, and their way in and the
  swipe that puts them away follow from it.

Push notifications are not part of this. They need AltShelf to keep a record of each reader's device, and it keeps
nothing about readers. That is the maintainer's decision, and it is on the main spec's §17 list.

### Task 59: Phase J gate, checked on a real iPhone

- [ ] `pnpm check`, `pnpm test`, `pnpm --filter @altshelf/web build`, `pnpm e2e`.
- [ ] Capture `/`, `/offline` and the install sheet for every device class in both schemes
      (`pnpm --filter @altshelf/web capture <out-dir>`), and look.
- [ ] On a preview deployment, on an iPhone running iOS 26 in Safari, check each and record the results in this task as
      a short table:
  - **First visit:** the install sheet does not appear.
  - **Second session:** it appears once. "Not now" is never asked again.
  - **Add to Home Screen:** the cabinet icon shows on the Home Screen, with "AltShelf" under it.
  - **Standalone launch:** Today with the tab bar above the home indicator, the status bar legible in both schemes, no
    Safari chrome.
  - **Get from the standalone app:** it opens AltStore (custom URL schemes from a Home Screen web app), and the Opening
    toast shows.
  - **Airplane mode:**
    - a visited app page opens with the banner and Get disabled;
    - an unvisited page shows `/offline`;
    - coming back online removes the banner.
- [ ] On desktop Chrome: the Today row says "Install", and accepting installs the app window.
- [ ] Commit any fixes, each with its test: `fix(web): …`. Run `pnpm plan:status`.

# Phase K — the review loop and the gate

### Task 60: screenshot baselines for every page, device class and scheme

**Files.**

- Create:
  - `apps/web/__e2e-tests__/screenshots.spec.ts`;
  - `apps/web/__e2e-tests__/support/placeholder.png` (a 1×1 neutral PNG);
  - `apps/web/__e2e-tests-snapshots__/` (baselines, generated in CI).
- Modify:
  - `apps/web/playwright.config.ts` (`webServer.env.ALTSHELF_NOW: '2026-10-19T09:00:00Z'`; a `toHaveScreenshot` default
    of `{ animations: 'disabled', caret: 'hide' }`);
  - `.github/workflows/e2e.yml` (a `workflow_dispatch` input, `update-screenshots`).

**Interfaces.**

- Consumes `now(lastIndexedAt: Date): Date` from `apps/web/lib/clock.ts` (Task 45; it honours `ALTSHELF_NOW` outside
  production) and `DEVICE_CLASSES` from `apps/web/__e2e-tests__/support/device-classes.ts` (Task 2 or 26).

- [ ] Failing test: `screenshots.spec.ts`, Chromium only (`test.skip(browserName !== 'chromium')`, with a comment on
      WebKit and `backdrop-filter`). Baselines are Linux only (`test.skip(process.platform !== 'linux')`), because the
      fonts differ by platform. It takes one
      `toHaveScreenshot(`${page.slug}-${device.name}-${scheme}.png`, { fullPage: true, maxDiffPixelRatio: 0.01 })` per
      page × `DEVICE_CLASSES` × `['light', 'dark']`, over:
  - Today, `/`
  - Apps, `/apps`
  - Games, `/games`
  - a category, `/categories/utilities`
  - search, `/search`
  - search results, `/apps?q=delta`
  - the directory, `/sources`
  - a source, `/sources/stix`
  - its apps, `/sources/stix/apps`
  - its news, `/sources/stix/news`
  - an app, `/apps/com.rileytestut.Delta`
  - its versions, `/apps/com.rileytestut.Delta/versions`
  - the source app page, `/sources/stix/apps/com.rileytestut.Delta`
  - news, `/news`
  - the guide, `/guide`
  - about, `/about`
  - status, `/status`
  - offline, `/offline`
  - not found, `/no-such-page`
- [ ] Make the images deterministic. Before each `goto`, `page.route` fulfils every `/_next/image**` request and every
      cross-origin image with `placeholder.png`, so no capture depends on a publisher's host. Mask nothing else.
- [ ] Run it and see it fail for want of baselines: `pnpm --filter @altshelf/web build && pnpm e2e screenshots.spec.ts`.
- [ ] Every page's instant already goes through `now()` (Task 45), so dates render the same under `ALTSHELF_NOW`. The
      existing unit tests stay green.
- [ ] Add the `update-screenshots` input to `e2e.yml`. When it is true, the job runs
      `pnpm e2e screenshots.spec.ts --update-snapshots` and uploads `apps/web/__e2e-tests-snapshots__` as an artifact.
      Trigger it over SSH-pushed changes (the gh token has no `workflow` scope), download the artifact, look at every
      image, and commit the baselines.
- [ ] `workflows.test.ts` stays green (no new workflow, no new permission).
- [ ] Run `pnpm e2e` in CI and see the screenshots pass against the committed baselines.
- [ ] Commit: `test(web): screenshot baselines for every page at three device classes in both schemes`. Run
      `pnpm plan:status`.

### Task 61: real devices

- [ ] On an iPhone (iOS 26, Safari), an iPad (iPadOS 26, Safari, landscape and portrait) and the same iPad with a
      trackpad attached, against a preview deployment, check each item and record it as found or fixed:
  - **Glass frosts what lies behind it** for:
    - the tab bar over a scrolled shelf;
    - the Get sheet over the app header;
    - the store picker;
    - the settings sheet;
    - the iPad's autocomplete panel over results;
    - the toast over artwork;
    - the iPad sidebar panel.
  - **The chrome per device:**
    - an iPhone in portrait and landscape gets the phone chrome;
    - an iPad in either orientation gets the top tab bar;
    - an iPad with a trackpad at 1180 still gets the top tab bar. If iPadOS reports `pointer: fine`, change the desktop
      query to `(any-pointer: fine) and not (any-pointer: coarse)` in Task 2's variant, with its conventions test.
  - **Safe areas:** the tab bar clears the home indicator; nothing sits under the Dynamic Island in standalone mode.
  - **Accessibility settings:**
    - Reduce Transparency gives every glass material its solid fill;
    - Increase Contrast gives glass its 1 px edge;
    - Reduce Motion cross-fades instead of sliding.
  - **Dark mode:** a black ground under the phone and tablet chromes.
  - **Launch screens** (Task 58a): added to the Home Screen, the app starts with the mark on the page's ground, in light
    and in dark, and on the iPad both ways up.
  - **Sharing to AltShelf** (Task 58a): on an Android phone, with the app installed, a source's address shared from
    another app opens that source, and one AltShelf does not have opens the submit form with the address in it.
- [ ] Fix every finding with a test where one can pin it, or record it with its milestone in the redesign doc's §12 (ADR
      0025: nothing deferred silently).
- [ ] Commit: `fix(web): …` for each fix, and `docs: real-device findings for milestone 4e`. Run `pnpm plan:status`.

### Task 61a: the page runs under the clock and under Safari's address bar

Found in real Safari (iOS 27.0, simulator) on 2026-12-24, and built the same day. The page was cut off at both, by a
flat strip in its own colour, where the App Store's art goes on. Two things of ours did it: UI SDK's toast region, an
open popover for as long as the page is, and the `translate` on the fixed product bar.

- [x] The toast region is not displayed while it is empty. UI SDK's live region is elsewhere and there from the start.
      While a toast shows, for its seconds, the strips are back: accepted, because a region that is not a popover would
      lie under an open sheet.
- [x] The product bar fades in where it stands, and no longer slides. Tried first: a pane sliding inside a fixed element
      that holds still. Slide against fade, at six positions each in the simulator: the strip cut the sliding bar off
      while it moved, and once stayed after the scroll had stopped, over the bar at rest. The fade never showed it. Its
      glass fades with it, the one place where glass may.
- [x] At its top a page goes on in its own colour behind the clock, and in an iPad's toolbar: `lib/page-top.ts` works it
      out from the layers a header or a wash is painted from, and the body has it until the header has left. An icon's
      own colours are not in the catalogue, so a header starts from the worked-out colour and turns into its icon's
      within 64 px; for an app or a source that names no colour, that start is a dark grey.
- [x] `screen-edges.test.ts` holds what a test can, and `docs/patterns/design-system.md` says why.

### Task 62: budgets

**Files.**

- Modify, only when a number moves:
  - `.size-limit.json`;
  - `budgets.json` and `lighthouserc.json`, together, as `performance-budgets.test.ts` requires;
  - spec §7.10.
- Also modify `.github/workflows/lighthouse.yml`, which gains `/games` and `/search`.

- [ ] Run `pnpm --filter @altshelf/web build && pnpm size-limit` and read the total against the 550 KB limit (549 KB
      measured on 2026-09-07).
- [ ] Look again at `minChunkSize` in `next.config.ts` and at each page's first load. It went from 10 KB to 5 on
      2026-12-24 for the search suggestions, and up to 10 KB above that day's first load was accepted for a page. The
      table is in that commit's message: with everything in, Today 382.9 KB in 32 files, Apps 400.3 in 35, an app 397.8
      in 35, a source 391.9 in 36, Sources 401.4 in 32, and 544.3 KB in all.
- [ ] If it is over, load what only a tap needs on the tap:
  - the Get flow's sheet and QR (`next/dynamic` inside `GetFlowProvider`);
  - the install sheet;
  - the autocomplete popup.

  Then measure again.

- [ ] If it is still over, stop and give the maintainer the measured number and what each new island costs. §7.10 makes
      a raised budget a dated decision, so write the maintainer's figure into `.size-limit.json` and §7.10's history
      with the date.
- [ ] Add `--collect.url="$URL/games"` and `--collect.url="$URL/search"` to `lighthouse.yml`, then run Lighthouse on the
      preview. Milestone 5's acceptance moves here: `/`, `/apps`, one app page and one source page within §7.10's LCP
      2.5 s, CLS 0.1 and TBT 200 ms. The accessibility category stays 1.0; record total blocking time and the script
      transfer per page in §7.10's history.
- [ ] Run `pnpm --filter @altshelf/web test:stories`: axe reports nothing new across every story, and no story added in
      this milestone is missing (`story-coverage`).
- [ ] Commit: `chore(web): milestone 4e measured against the budgets` (or `docs:` if only §7.10 moved). Run
      `pnpm plan:status`.

### Task 62a: the repository's front page

- [ ] `README.md` shows the new design: Today and an app page on a desktop, and four iPhone screens, light and dark
      through `<picture>`, from the built site by the capture script, with
      `pnpm --filter @altshelf/web capture --readme`. Under 1.5 MB together.
- [ ] It says what AltShelf is, links altshelf.app, and covers adding a source, running it, the workspaces, the API and
      the licence, in that order. "Status: foundation" goes.
- [ ] Owed by Task 58a: the seven pictures of the install dialog, from the finished site with the real catalogue, with
      `pnpm --filter @altshelf/web capture:install`. Look at each, and commit them with the list the script writes.
- [ ] The repository's social preview is the share card. Setting it is the maintainer's step, in GitHub's settings.
- [ ] Commit `docs: a front page that shows the site`; `pnpm plan:status`.

### Task 63: the milestone gate

- [ ] `DESIGN.md`: the Components section names the new components (tab bar, lockup, editorial card, ambient, settings
      sheet, store picker, responsive popover, autocomplete, toast, Get flow, install sheet, offline banner). Overview,
      Shapes, and Elevation & Depth describe the three chromes and the materials. Then `pnpm design:sync` and
      `pnpm design:lint`.
- [ ] The spec's §16, row 4: document 4e marked delivered. The redesign doc's §12 lists what remains, each with its
      milestone.
- [ ] Delete anything left in `packages/ui` that knip and a repository search find no consumer for (Task 1a took the
      first ten). Note any that gained one in `docs/ui-drift`.
- [ ] Run, in order: `pnpm check`, `pnpm test`, `pnpm --filter @altshelf/web test:stories`, `pnpm build`, `pnpm e2e`,
      `pnpm size-limit`. All are green.
- [ ] Set this plan's `**Status:**` to `complete` and run `pnpm plan:status`. `plan-progress.test.ts` passes.
- [ ] Commit: `docs: milestone 4e complete`. Then follow `superpowers:finishing-a-development-branch` for
      `feat/m4e-redesign`, with the sequence below.

#### The first hours, step by step

Written on 2026-12-24 from the review of the data and the server. Follow it in this order, and write down what differed.

**Before the merge**

- [ ] After that day's scheduled Index run has ended, and while none is running, keep a copy of the catalogue outside
      the release: `gh release download snapshot --pattern catalogue.db`. The new `index.yml` keeps the file it
      replaces, but the one in place until the merge does not.
- [ ] Note the live deployment on Vercel, to return to.
- [ ] `m4e/kinds` is merged into the branch. Its new kinds need every feed read again, and only the first upgrade of the
      old file asks for that.
- [ ] `check` runs again and is green: the rule on `main` asks for it, and a revert needs it as much as the merge does.
      Leave CI on until the launch has settled.
- [ ] Actions minutes are left. Without them neither the deployment nor the index run starts, and the old site stays.
- [ ] A preview with the six languages, whose router is the only one that reads the proxy's patterns as they will be
      read (ADR 0050):
  - `/apps` asked for with `accept-language: el-GR` and `it-IT,en;q=0.9,fr;q=0.8`: a 307 to `/el/apps`, and the English
    page. With `EL-gr`, an empty header and one of 8 KB: write down what comes. In the logs, the proxy ran for the first
    and for no English reader.
  - `/about` asked for as each language in turn, with and without the cookie, twice: the second round answers from the
    edge, each in its own language, and the 307 itself is never a `HIT`.
  - `/el/guide/opengraph-image` has Greek letters and not the plainer card, whose only trace is an error in the log.
    Note the size of the function and how long its first answer takes.
- [ ] The firewall has its rules: `/api`, the pages without `/api`, `/_next` and `/.well-known`, and `submit`.

**The merge**

- [ ] Merge. The push starts Deploy and Release, and CI and E2E if they are on. Release renews its "version packages"
      pull request and publishes nothing.
- [ ] Deploy pulls the old catalogue, upgrades its copy, builds, and ends only when the site names this deployment. If
      the download or the build fails, the old site stays and the run is red. If it succeeds, the domain has changed.
- [ ] Open `/`, an app, a source and `/submit`, on a phone and on a desktop. On the old data most apps stand under
      Other, there is no Emulators shelf, and labels are joined from every copy, so a developer's own app can read
      "Tweaked". Nothing mature is shown unblurred that was blurred before.

**The new catalogue, at once**

- [ ] `gh workflow run index.yml --ref main -f deploy=true`. It upgrades the published file, reads every feed in full,
      asks the App Store about nearly every app, publishes, and then deploys. Expect about four minutes before the
      deployment.
  - It failed before "Publish the snapshot": nothing has changed. Run it again.
  - It failed in that step: the release still has `catalogue.db` or `catalogue-previous.db`, and the next run starts
    from whichever was uploaded whole. A deployment needs `catalogue.db`, so run Index first. If
    `gh release view snapshot --json assets` shows an asset in the state `starter`, its upload broke: delete it first,
    with `gh release delete-asset snapshot <its name>`.
  - Its log says "starting from an empty one": cancel it, and put the copy from the first step back with
    `gh release upload snapshot catalogue.db --clobber`.
- [ ] Health runs after it, on the snapshot it published. Only sources that do not answer are missing from Today's
      cards.
- [ ] Look at the site again. `/api/health` gives the new date and the new deployment, the number of apps is about what
      it was, and far fewer stand under Other: that says whether the App Store answered. An icon of a source that keeps
      its pictures on a host of its own loads.
- [ ] The purge between the two deployments: `/about`, `/sources` and `/api/v1/sources` answer `x-vercel-cache: MISS`
      first and `HIT` after. `/api/health` cannot show this, because it is never kept.
- [ ] The limit on submissions: the sixth within an hour is refused. Send the address of a source that is already
      listed, which opens nothing. If it is not refused, the site is safe without the limit: BotID stands in front of
      the form, and every submission is a pull request that somebody reads. The form's own address can be limited at the
      firewall instead. The maintainer decides whether to do that or to leave it at BotID.
- [ ] The three checks of the languages on the preview, again on the site itself. Facebook's Sharing Debugger on
      `/el/apps/<id>` shows the Greek card and the Greek address.
- [ ] For a week: the ISR writes and the invocations by language, `/de`, `/el`, `/es`, `/fr` and `/pt-BR` beside the
      addresses without one. ADR 0050 says what they may cost and when to think again.
- [ ] The next scheduled Index run is the first of the new workflow to deploy without being asked. Look at it, and at
      the Health job in it, that day.

**The way back**

- **At once:** Vercel's rollback to the deployment noted above. It carries its own catalogue. By Vercel's documentation
  new production deployments then do not take the domain until one is promoted, so every Deploy run ends red after
  fifteen minutes, as it should, and the cure has to be promoted by hand. (Read, not tried.)
- **It does not take the service worker back.** The version before this one has no `/serwist/sw.js`, so a device that
  has visited keeps the new worker. That worker asks the network first, so readers do get the old site. But the old
  store switch does not tell it to drop its pages, and on a slow or lost network it can show another store's page. So
  the rollback is a stopgap.
- **To stay back:** a deployment of the old site that keeps `app/serwist/[path]/route.ts` with a worker that withdraws
  itself, as that file describes, and without the provider in the layout. It is a commit on `main`, so it needs `check`.
  The old code reads the new catalogue. A plain revert takes the workflows back too, and with them the copy `index.yml`
  keeps: download one first.
- **Forward again after a revert:** the old code stored the feeds that changed meanwhile without the new columns, and
  the upgrade will not ask for them again. Clear `content_hash`, `etag` and `last_modified` of every source in the
  published file before the first new run.
- `CRON_SECRET` is no longer read, but the old site does not start without it. Take it out of Vercel only when nobody
  will go back.
