# The redesign: the App Store on every screen, in Luma and Liquid Glass

Date: 2026-10-19. Status: draft, for the user's approval. Written at the end of the redesign conversation of 2026-10-17
to 2026-10-19.

Mockups: the Claude Design canvas "AltShelf layouts", which is private to the maintainer. It holds every page and state
on iPhone (390 px), iPad (1180 px landscape) and desktop (1440 px), each in light and dark, plus the final logo. Board
names are given below as `PhoneApp`, `PadGet`, `DeskSearch` and so on; a board's dark twin is the same name with `Dark`
appended. The canvas is the visual reference; this document is the contract. Where they disagree, this document wins and
the canvas is wrong.

This document amends `docs/specs/2026-09-02-altshelf-design.md`. §9 below lists exactly what it supersedes.

## Amended on 2026-12-23

A working prototype of this design was built and approved. It settles these points, and wins over the text below them:

1. **UI SDK replaces Base UI** as the primitive library (ADR 0049). Read "Base UI" below as UI SDK, except where the
   text describes shadcn's registry.
2. **Labels sit on a copy, never on the app** (§7.7, §7.8). An app shows the labels of the copy AltShelf recommends.
   Labels no longer join across sources.
3. **Emulators are a shelf and a list inside Games** (§5, §12), decided at index time. They are not a category.
4. **A fifth material, thick glass** (§4.2), for a surface with words to read: sheets, popovers, menus, dialogs, toasts
   and the product bar.
5. **Edge to edge at every width.** A page's or a header's colour reaches both edges of the screen, under the sidebar
   too. Content is at most 1260 px wide on a tablet and 1340 px on a desktop. A shelf scrolls to the screen's edge.
6. **The product bar.** On a phone, an app or source page shows a floating glass bar with the back button, the icon, the
   name and Get once its header has scrolled away.
7. **"Download the app file" is in the desktop Get popover** (§7.1), for AltServer and Sideloadly. It shows only for a
   copy with an https archive, never for a PAL app, and its size is beside it.
8. **The tagline is "Every AltStore source, on one shelf."** (§8).
9. **The materials' values are the approved ones** (§4.2, Appendix A), and `globals.css` holds them. Under Increased
   Contrast glass is solid, with a 1 px line in the words' own colour.
10. **Four desktop type roles are the approved ones, not §20.4's** (§4.2): the large title 28/34, a section title 20/26,
    body 15/22 and a subtitle 13/17. The other seven keep §20.4's, and the phone's and iPad's are as written below.

## 1. Intent

AltShelf is about to be announced on Reddit, and its first screen is its pitch. Today it is a faithful clone of the
`apps.apple.com` **website** at every width (spec §20). On a desktop that is right. On a phone it is the website's phone
chrome — a 44 px bar, a hamburger and a drawer — which reads as a website, not as the App Store people know from their
iPhone. The user wants:

- **On a desktop, `apps.apple.com`.** Unchanged in spirit from §20.
- **On an iPhone and an iPad, the App Store app** as of iOS and iPadOS 26: a floating glass tab bar, large titles, push
  navigation with floating back buttons, sheets.
- **Modern and beautiful, AAA, Apple HIG.** The user's words: "AAA quality", "modern and beautiful", "go full on liquid
  glass aesthetics".
- **Consistent.** Earlier passes had four row styles and two carousel behaviours. There is one lockup, one card, one
  shelf.
- **A brand.** A logo, an app icon and a wordmark that belong to AltShelf and are recognisably of the AltStore world.
- **A proper PWA.** Installable to the Home Screen with a real icon, with an offline state.
- **Built from shadcn first.** shadcn's Base UI primitives (shadcn is fully Base UI here), then third-party Base UI
  registries, then our own, in that order.

Success, in the user's terms: a reader on an iPhone who adds AltShelf to the Home Screen feels they are in the App
Store; a reader on a desktop sees `apps.apple.com` with AltStore's colours; nothing on any screen looks unfinished.

## 2. Goals, non-goals, anti-goals

**Goals.**

1. Three chromes, one per device class (§4.1): iPhone, iPad, desktop.
2. One visual language (§4.2): shadcn **Luma** geometry with a **Liquid Glass** control layer, in light and dark.
3. Apple's ambient colour where Apple has it (§4.3).
4. Every page and state in the canvas built (§5), including the ones that do not exist today: Games, the Search tab, the
   guide, source health, 404, offline, the PWA install sheet, the installer picker, the desktop Get popover with a QR
   code.
5. The component set consolidated (§6): one lockup, one editorial card, one shelf.
6. The cabinet logo, icon and wordmark everywhere (§8), replacing milestone 7's open brand task.
7. A PWA that installs, launches standalone and survives going offline (§7.4).
8. Pages from the edge at the least cost (§7.10).

**Non-goals.**

- No new catalogue data, except a category and labels for every app (§7.8). No ratings, download counts or "popular"
  claims: AltShelf has none of those facts. An order derived from a fact AltShelf does hold is fine under its honest
  name. Today's "Carried by the most sources", with its rank numbers, stays, and the category sort is "Most sources",
  never "Popular".
- No change to the feed parser, the registry, the database or the indexer beyond what a page needs to read. The known
  exceptions are:
  - the two new stores in `@altshelf/core` and the catalogue filter (§7.2);
  - categories, the feed's `nsfw` field and flag suggestions (§7.8);
  - artwork colour, should it ever be needed (§4.3).
- Single-source mode stays milestone 8's (ADR 0038). The redesign does not design its chrome.
- No native app. The PWA is the app.
- No refraction. The edge-bending "lens" of Apple's Liquid Glass is out (§4.2).

**Anti-goals** — what would make this a failure even if it technically works:

- Glass on content. Cards, rows and body text stay solid and readable; glass is only the floating control layer.
- A generic store look: a random shopping-bag logo, a purple gradient, invented metrics, stock illustrations.
- Anything technical on screen: bundle identifiers, feed URLs, JSON, hashes, build numbers (CLAUDE.md rule 11).
- Third-party glass libraries. The user looked at LiquiKit and said "looks really nice but too much". Our glass is
  Apple's own web recipe in CSS.
- A JavaScript carousel. Shelves stay native scroll-snap.
- Books, spines or bookends in the brand. AltShelf offers apps, not books (the user's correction).

## 3. Constraints

Everything in `CLAUDE.md` binds this work. The ones a designer is most likely to trip over:

- Base UI only; no Radix, no `vaul`, no `lucide-react`. Icons are Hugeicons through
  `packages/ui/src/components/icon.tsx`. The canvas draws its icons as inline SVG; the builder maps each to its
  Hugeicons equivalent.
- `packages/ui/src/styles/globals.css` is the only definition of a design token. `DESIGN.md` is generated from it by
  `pnpm design:sync` and is never hand-edited.
- ADR 0036 limits the token vocabulary to shadcn's names, amended by ADR 0040 for the publisher pair. §4.2 says how the
  glass materials respect that.
- Colours are oklch (ADR 0033).
- Tests first (TDD) for every behaviour change, from the presets in `tooling/vitest`; Playwright for end-to-end, in
  Chromium and WebKit.
- `docs/patterns/storefront-review.md`: every storefront component is reviewed at all three sizes and in both schemes.
- iOS Safari is the primary browser. Anything that only works in Chromium is an enhancement, never the design.
- Performance budgets stay: `pnpm size:copies` and the Lighthouse budgets of milestone 5's acceptance.
- No absolute local path, home directory or machine name in anything committed.
- Convention tests in `apps/web/__tests__/conventions/` pin today's design system. `stylesheet.test.ts` pins:
  - the exact list of `@utility` names;
  - radii and shadows from the scale only;
  - no `light-dark()`;
  - only five names of our own (`tint`, `tint-foreground`, `footer`, `ribbon-foreground`, `chip`; `scrim` since
    2026-12-24);
  - type roles with no media query;
  - one page ground per scheme.

  Elsewhere, `layout.spec.ts` pins the chrome per width and `one-scrim` pins the overlay class. The redesign changes
  several of these on purpose, so each changes test-first, in the same task as the change it permits.

- `no-data-skeletons.test.ts` stays (ADR 0044): the catalogue ships with the deployment, a page's reads cost under 3 ms,
  and a loading boundary only paints skeletons the reader never needed. The previous page stays until the next is ready,
  as on `apps.apple.com`. The canvas's `PhoneLoading` board is therefore **not** built as a route boundary (my call); a
  skeleton is allowed only inside an island that waits on something genuinely request-shaped.

## 4. The design

### 4.1 Three chromes

The chrome is chosen by CSS alone, from width and input, so the server renders it and nothing flashes on hydration. All
three are in the HTML; media queries show one.

| Device class                     | Media condition (my call, see below)                             | Chrome                                                                                                                                                                                                                                                                                                                                                                             | Boards               |
| -------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| iPhone                           | below `md` (740 px)                                              | Floating glass **tab bar** at the bottom: Today, Apps, Games, Sources, with **Search as a separate round glass button** beside it (iOS 26). No logo on tab pages, as in the App Store app. Large title at the top of each tab page. Pushed pages (app, source, category, see all, version history) get a floating round glass back button and, where there is one, a share button. | every `Phone*` board |
| iPad, and narrow desktop windows | from `md`, unless the desktop condition holds                    | Floating glass **tab bar at the top centre** (iPadOS 26): a sidebar-toggle circle at the start, the four tabs, a search circle at the end. Content starts below it. The toggle opens the desktop sidebar's contents as a floating glass panel over the page.                                                                                                                       | every `Pad*` board   |
| Desktop                          | from `lg` (1000 px) **and** `(hover: hover) and (pointer: fine)` | A **floating glass sidebar** in the macOS Tahoe manner: 12 px inset from the window, 28 px corners, the page's ambient wash running underneath it. At the top, today's **store switcher**, "AltShelf for every store ⌄" with the small mark (§7.2); then the search field with suggestions, Today / Apps / Games / Sources, a Categories group, and Settings at the foot.          | every `Desk*` board  |

The media conditions are my call, not the user's. They make an iPad in landscape (1180 px, touch) get the iPad chrome
and a laptop at 1440 px get the sidebar, which is what the canvas shows. An iPhone in landscape (844–932 px wide, under
600 px tall) keeps the **iPhone** chrome: the iPad chrome also requires a height of at least 600 px. The builder
verifies the conditions on a real iPad with and without a trackpad, and may adjust the pointer test if iPadOS reports a
trackpad as the primary pointer; the rule to preserve is "an iPad looks like the iPad App Store".

**What follows the device class, and what follows the width** (my call). The device class decides:

- the chrome;
- the dark page ground (§4.2);
- how overlays present: sheets on the iPhone, popovers and pushed pages on the iPad, popovers and dialogs on the
  desktop;
- the affordances that need a mouse: shelf paddles and hover states also require `(hover: hover)`, so an iPad never
  shows paddles.

The width still decides the furniture inside a page: grid and shelf columns, gutters and the type roles of §20.4, as
today. On the iPad, version history is a pushed page, as on the iPhone. Pages with no iPad board compose their iPad form
this way.

This reverses §20.1 and §20.5's phone chrome (the website's bar and drawer) and §19.1's amendment that put the sidebar
on tablets. Today `HubChrome` (`modules/hub/chrome.tsx`) and `StorefrontChrome` (`modules/storefront/chrome.tsx`) each
render `StorefrontSidebar` from `sm` and `MenuBar` below it; the tab bar replaces `MenuBar`, and the hub and a source
storefront share the same three chromes. The `layout.spec.ts` matrix moves with it. So does
`docs/patterns/storefront-review.md`: its three review sizes become a phone at 390 px, an iPad at 1180 px with touch
emulation, and a desktop at 1440 px.

### 4.2 Visual language: Luma, plus Liquid Glass

**Luma** is already the repo's shadcn style (`base-luma`). shadcn describes it as "inspired by macOS Tahoe, minus the
glass": rounded geometry, soft elevation, a hairline ring, open spacing. We keep its geometry and add the glass back the
way iOS 26 and macOS Tahoe use it: **glass is the floating control layer; content stays solid.**

**Geometry.** These replace §20.3's App Store radii for the components named; everything else in §20.3 stands.

| Thing                                                       | Shape                                                                                                                                              |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Content card (hero, Today, list card, source card)          | 32 px corners on desktop and iPad, 28 px on a phone; ground `card`; a 1 px ring at 5 % foreground (10 % dark) and a soft two-layer shadow          |
| Popover, menu, autocomplete panel                           | 28 px; items are 16 px pills inside                                                                                                                |
| Dialog (desktop)                                            | 32 px                                                                                                                                              |
| Phone sheet                                                 | 38 px, inset 8 px from the screen edges, floating                                                                                                  |
| Buttons, chips, segmented controls, search fields, tab bars | full pill                                                                                                                                          |
| App and source icons                                        | the same squircle, `--radius-icon` (today 23 % of the icon's size; the canvas used 22.5 %). Source icons are never circles (the user, 2026-10-17). |

The radius scale already has Luma's two large steps: `3xl` is 28 px and `4xl` is 32 px in `globals.css`, pinned by
`stylesheet.test.ts` and recorded in §20.3. ADR 0042's text and the comment above them in `globals.css` still say "3xl
is 2xl and 4xl is the pill"; both are stale and get corrected. The redesign uses those steps for the shapes above, the
pill is `rounded-full`, and the phone sheet's 38 px is one more named step. Every other step of §20.3 stays.

**Materials.** Four, defined once in `globals.css` and named from components; never hand-written in a component.

| Material         | What it is                                                                                                                                                                                                                                          | Where                                                                                                                                                                                                              |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Glass**        | a translucent white (dark: grey) gradient fill, `backdrop-filter: blur(22px) saturate(185%)` (dark: `blur(24px) saturate(170%)`), a 0.5 px edge, an inner specular rim (1 px highlight at the top, a fainter one at the bottom), a soft drop shadow | tab bars, the desktop sidebar, the iPad sidebar panel, floating back/share/close buttons on solid ground, search fields, chips, segmented tracks, sheets, dialogs, popovers, menus, the autocomplete panel, toasts |
| **Clear glass**  | a much thinner white fill, `blur(14px) saturate(170%)`, a white 25 % edge, white words                                                                                                                                                              | controls that sit on artwork or a colour field: Get / Add / Share on a product header, the back button over a header, the Get pill on a Today card                                                                 |
| **Tinted glass** | the key colour as a vertical gradient with a light inner rim and a key-coloured glow                                                                                                                                                                | the primary action: Open in AltStore, Submit, a full-width sheet button, the active chip                                                                                                                           |
| **Card**         | Luma's solid card (above)                                                                                                                                                                                                                           | all content                                                                                                                                                                                                        |

The exact values are in Appendix A, taken from the canvas.

**Amended 2026-12-25:** glass blurs only what is behind something that floats over a moving page: the bars, the
overlays, the product bar, the offline banner and a shelf's paddles. The rest keeps its fill, edge, rim and shadow, and
has no filter. Apps had 37 panes that blurred, 17 of them on an iPhone's screen, and two are left.

**Tokens and ADR 0036.** `globals.css` already has a family of material utilities (`backdrop-material`, `-thick`,
`-bar`, `-card`, `-hero`), and `button.tsx` has a `glass` variant. The four materials replace that family as `@utility`
classes (for example `material-glass`, `material-clear`, `material-tinted`, plus the card treatment on the vendored
`card`), composed from shadcn's existing names plus literal oklch values, with `.dark` variants. That keeps ADR 0036's
rule that the token vocabulary is shadcn's. If a value has to vary by scheme and cannot be expressed without a new
custom property, the builder adds the smallest set of `--glass-*` names through an ADR that amends 0036, as ADR 0040 did
for the publisher pair. This is my call.

**Layering rules for glass.** These come from a bug found in the canvas on 2026-10-18 and measured in Chromium. A glass
element only frosts what is painted inside its _backdrop root_, the nearest ancestor drawn as its own compositing group.
Outside that group it shows the page through its tint, sharp. The spec's triggers are `opacity < 1`, `filter`, `mask`,
`clip-path`, `mix-blend-mode` and `backdrop-filter` on an ancestor. Chromium also turns a `z-index` or `isolation`
stacking context into one once it holds blending, filters or other glass.

1. **Overlays live in the top layer.** Popovers, menus, the autocomplete panel, sheets, dialogs and toasts render
   through Base UI's `*.Portal` into `body`, never inside the header, card or sidebar that triggered them.
2. **No glass inside glass.** A control inside a glass panel or strip uses a plain fill, without its own
   `backdrop-filter`. Example: the Get pill in a Today card's frosted lockup strip; the search field inside the desktop
   sidebar.
3. **No `z-index` wrapper around header content.** The wash comes first in DOM order instead, so the header's glass
   buttons frost the artwork.
4. **Never animate `opacity` on a glass element.** The blur vanishes while it fades; fade an inner layer instead.

**Fallbacks.** With `prefers-reduced-transparency: reduce`, or where `backdrop-filter` is unsupported, every glass
material becomes its solid equivalent (the fill at full opacity, the edge and the shadow kept). With
`prefers-contrast: more`, the glass edge becomes a 1 px `border` colour line (`globals.css` already has a
`prefers-contrast` block to extend). Both are my calls; the first also meets spec §7.11, which asks for a
reduced-transparency path that does not exist today.

**Type.** The phone and iPad use the iOS roles: large title 34/41 bold, hero title 28/32 bold, section title 22/28 bold,
row name 16/21 semibold, body 15/20, meta 13/17 secondary, eyebrow 13/16 semibold uppercase, tab label 10/12. The
desktop keeps §20.4's `apps.apple.com` roles (large title 28/34 on the canvas; §20.4 is the authority for the exact
desktop values). Product titles are tracked −0.02 em. The font stays the system font, so it is SF on Apple devices.

**Colour.** The palette is unchanged: AltStore's teal key colour and its dark mint (ADR 0031), publisher colour as ADR
0040's pair. **The current, measured tokens in `globals.css` win** wherever the canvas's values differ (Appendix A lists
the canvas's own values, which were approximations). **Amended on 2026-12-23:** the design approved that day wins over
both for the key colour and its foreground, the card, the popover, the border, the muted and accent fills and the
secondary label, light and dark. `globals.css` holds its values, and every pair the contrast tests score reaches AA on
them. Two things are new:

- the glass values in Appendix A, which have no counterpart today;
- **the dark page ground follows the device class**: black under the iPhone and iPad chromes, as in the iOS App Store,
  and today's measured `oklch(0.1957 0 0)` under the desktop chrome. Today one dark ground serves every width (§20.2,
  pinned by `stylesheet.test.ts`, "one page ground per scheme"); that rule changes to "one page ground per scheme per
  chrome", under the same media condition as §4.1. Cards and rows keep their current dark values.

Both are my calls. `DESIGN.md`'s lines on a per-width dark ground are stale today and are rewritten with the rest.

### 4.3 Ambient colour

Measured on `apps.apple.com` on 2026-10-17. The colour always comes from the artwork, never from AltShelf's palette.

| Recipe                      | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Where                                                                                                                                           |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. Page wash**            | the hero card's publisher colour, made brighter by a gradient (amended 2026-12-25): each channel by 1.35 in the middle and by 1.21 at the edge, as a white and a grey icon lit it before, behind the large title and the hero card. Where the publisher chose no colour, a grey at 20 % over the key colour. No picture and no filter: a live blur of 100px stopped the page in Safari on an iPhone for as long as a finger rested on a link. A veil over it (light: `oklch(0.97 0.002 286)` at 62 %, dark: black at 45 %), and a gradient to the page ground by about 80 % of its height | Apps, Games, every category page; all three devices. Apple drops it below 484 px; we keep it on phones (my call)                                |
| **B. Hero protection**      | the publisher's colour, lit by the app's icon as recipe A is, blurred by 40 (amended 2026-12-24); without a colour, the icon at 60 % over the key colour, `blur(40px) saturate(3) brightness(0.6)`. The words stand on a shade that rises from the foot to 62 % black                                                                                                                                                                                                                                                                                                                     | hero cards on Apps, Games, categories; Today feature cards                                                                                      |
| **C. Product header**       | the icon, cover-fit and blurred into a colour field (`blur(70px) saturate(1.5)`, scaled 1.6), a rotated desaturated copy in `overlay` blend, a gradient to 80 % black at the foot; the icon in front with a **glow** (a second copy behind it, `blur(60px)`, scaled 1.5). 286 px tall on the desktop, from the top of the screen on phone and iPad                                                                                                                                                                                                                                        | every app page and every source page, all devices. A source's header uses the source icon, with recipe D from its apps' colours over it at 60 % |
| **D. Four-corner gradient** | four radial gradients from the listed apps' colours, darkest first: bottom-left, top-right, bottom-right, top-left                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | list cards (a source's picks), the source spotlight, category tiles, collection headers                                                         |

No wash on: Today (its cards carry the colour), the Sources directory, See All, Search, Version history, the guide,
Submit, 404, Status.

**Where the colour comes from.** Apple stores one background colour per artwork. AltShelf stores the publisher's
`tintColor` (ADR 0040's pair). Recipes A and C blur the artwork itself, so the stored colour is only the ground while
the image loads; the tint serves. Recipe D needs one colour per listed app; the tint serves there too, falling back to
the key colour. My call: the redesign uses the tint and does not add colour extraction to the indexer. The builder
measures how many catalogued apps lack a `tintColor`. If enough lack one that recipe D looks flat, colour extraction at
index time becomes a separate decision for the user.

### 4.4 Motion

Spring-like and short. Sheets and popovers scale from their trigger and fade their content; the tab bar's selection pill
slides between tabs where the browser has the View Transitions API. A page is there at once, on every device (amended
2026-12-24: a pushed page was to slide in, and Safari drops what lies behind the clock and the address bar while one
does). Everything honours `prefers-reduced-motion: reduce`; the selection then does not move. The exact curves are the
builder's.

## 5. Pages and states

Every board in the canvas is a page or a state to build, except `PhoneLoading` (§3). Routes are under
`app/[locale]/(hub)/`; **new** marks a route that does not exist today.

**Pages** (each on iPhone, iPad and desktop; boards exist for the devices named):

| Page                 | Route                                                      | Boards                                          | What it shows                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------- | ---------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Today                | `/`                                                        | `PhoneToday`, `PadToday`, `DeskToday`           | date eyebrow and large title, the store pill (the plan's amendment 39, over the settings button of §7.5 and the chip of §7.2); then the sections of §7.6. The canvas's story card is not built, and its "Play the classics" list becomes a source's picks                                                                                                                                 |
| Apps                 | `/apps` with no query                                      | `PhoneApps`, `DeskApps`                         | page wash (A); an inset hero card (B) with paddles and a dots pill on desktop; category chips; shelves of lockups; "Sources to start with"; category tiles (D). Games are left out, as on the App Store                                                                                                                                                                                   |
| Games                | `/games`, **new**                                          | `PhoneGames`                                    | the Apps template over the `games` category. `/categories/games` redirects here. **No iPad or desktop board was drawn**; they are the Apps template                                                                                                                                                                                                                                       |
| Category             | `/categories/[category]`                                   | `PhoneCategory`, `PadCategory`, `DeskCategory`  | back button, large title over the wash (A), hero card, segmented sort (Most sources · Recently updated · A–Z), lockup list or grid, "Sources with …" shelf                                                                                                                                                                                                                                |
| Sources directory    | `/sources`                                                 | `PhoneSources`, `DeskSources`                   | title, search field, the trust filter as a segmented control with today's options, a count line, source rows or cards with **Add**, "Submit a source", pagination on desktop                                                                                                                                                                                                              |
| Source               | `/sources/[slug]`                                          | `PhoneSource`, `PadSource`, `DeskSource`        | product header (C + D), Add and Share in clear glass, a ribbon of facts, a featured card, the apps as lockups, betas, news, about, "Report a problem"                                                                                                                                                                                                                                     |
| App                  | `/apps/[bundleId]` and `/sources/[slug]/apps/[bundleId]`   | `PhoneApp`, `PadApp`, `DeskApp`                 | product header (C) with the glowing icon, name, subtitle, "source · Official" link, **Get** with "Opens in AltStore" under it, Share; ribbon (source, version, size, requirement, category); screenshots shelf; What's New with a version-history link; About, clamped; "Available from" (hub page only); Information, with the permissions in plain words as today; "More from <source>" |
| See All              | the shelf's own route (for example `/sources/[slug]/apps`) | `PhoneSeeAll`, `DeskSeeAll`                     | back, title, a plain lockup list or grid                                                                                                                                                                                                                                                                                                                                                  |
| Search tab           | `/search`, **new**                                         | `PhoneSearch`, `PhoneSearchNone`                | the phone's Search tab: the field, recents, "Discover" suggestions, category tiles; the empty state with closest matches and "Suggest a source"                                                                                                                                                                                                                                           |
| Search results       | `/apps?q=` today                                           | `PhoneSearchResults`, `PadSearch`, `DeskSearch` | results as lockups with a three-screenshot strip, then a Sources section; on iPad and desktop the suggestions panel over the page. Whether results move to `/search?q=` is the builder's call, provided old URLs keep working                                                                                                                                                             |
| Version history      | `…/versions`                                               | `PhoneVersions`, `DeskVersions`                 | a pushed page on the phone, a glass dialog over the app page on the desktop                                                                                                                                                                                                                                                                                                               |
| How installing works | `/guide`, **new**                                          | `PhoneGuide`, `DeskGuide`                       | the mark; three steps (pick the app that installs, add the source, get the app); what a source is; Official and Community; "Choose your store"                                                                                                                                                                                                                                            |
| Submit a source      | `/sources?submit=true` today (`/submit` redirects there)   | `PhoneSubmit`, `DeskSubmit`                     | the URL field with a check, and the found / new / already-listed states. The boards draw it as a page; whether it stays a sheet over the directory is the builder's call                                                                                                                                                                                                                  |
| Source health        | `/status`, **new**                                         | `DeskStatus`                                    | last checked, summary tiles, a table of failing sources in plain words                                                                                                                                                                                                                                                                                                                    |
| Not found            | `not-found.tsx`, **new**                                   | `PhoneNotFound`, `DeskNotFound`                 | the mark, "This page isn't on the shelf", closest matches, Today and Search buttons                                                                                                                                                                                                                                                                                                       |

Pages with **no board** take the nearest board's parts: `/news` and `/sources/[slug]/news` are the See All template with
news cards; `/about` is the guide's layout.

**Categories are the eight `@altshelf/core` documents** (`packages/core/src/categories.ts`): developer, entertainment,
games, lifestyle, other, photo and video, social, utilities. The canvas's "Emulators" category does not exist; its
boards stand for any category page, and its emulator apps belong to `games`. The sidebar's Categories group and the Apps
chips list the seven that are not games.

**Trust** keeps today's four levels (official, developer, community, unverified), their badges and the directory
filter's options; the canvas named only Official and Community for brevity. Only the look changes (my call).

**States.**

| State              | Boards                                                                      | Behaviour                                                                                                                |
| ------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Get                | `PhoneGet` (sheet), `PadGet` (popover anchored to Get), `DeskGet` (popover) | §7.1                                                                                                                     |
| Opening            | `PhoneGetOpening`                                                           | the Get pill shows a spinner; a glass toast at the top says "Opening AltStore…" with "Didn't open? Get AltStore"         |
| Store picker       | `PhoneStorePicker`                                                          | the installer picker sheet, §7.2                                                                                         |
| Available from     | `PhoneAvailableFrom`                                                        | a sheet listing every source that carries the app, with its trust, version, date and labels, the recommended one checked |
| Offline            | `PhoneOffline`                                                              | a banner, "You're offline. Showing what you saw last.", over the cached page; Get disabled                               |
| Add to Home Screen | `PhoneInstallPWA`                                                           | §7.4                                                                                                                     |

These states have **no board** and are built from the parts above:

| State                 | Where                                    | Behaviour                                                                                                                                                          |
| --------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mature                | lockups, cards, app and source pages     | icon, screenshots and artwork blurred by `Sensitive` with tap to reveal; the Mature label; Settings → Sensitive content → Show turns blur off everywhere (spec §9) |
| Labelled              | lockups, ribbons, "Available from"       | Tweaked build, Needs a jailbreak, Beta, AltStore PAL only, Patreon as badges (§7.8); spec §9's Notices line under the ribbon the first time a label class appears  |
| Not for your store    | app page                                 | when the chosen store can install no copy: no Get; one line naming the stores that can, each a one-tap switch of the store                                         |
| Gone                  | app or source no longer in the catalogue | the 404 with its closest matches                                                                                                                                   |
| Source not responding | source page, app page                    | a quiet line, "This source hasn't responded since <date>. Showing what it last said.", from the health data the indexer keeps                                      |
| Error                 | `error.tsx` (exists today at two levels) | the mark, one plain sentence, "Try again"                                                                                                                          |

## 6. Components

The order of preference holds: a shadcn Base UI component as-is, then a restyle of it, then a third-party Base UI
registry item, then our own. The full index — all 65 `base-luma` components against the repo, and 108 Base UI registries
searched — was made on 2026-10-17; its conclusions are these.

| Need                                                                                                                                                     | Action                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Lockup** (the one app row)                                                                                                                             | **Merge** `app-row`, the row in `search-card`, the rows in `available-from`, and the lockups inside `hero-card` and `feature-card` into one `lockup` on shadcn `item` (Base UI `useRender`, so the row can be the link). Sizes 64 (desktop lists), 56 (phone and iPad lists), 48 (compact rows); tones plain and on-colour; a labels slot (§7.8); a Get or Add action slot that renders a button **beside** the link, never inside it (§7.1) |
| **Editorial card**                                                                                                                                       | **Merge** `hero-card` and `feature-card` into one `editorial-card` with variants expanded and today (the canvas's story card is dropped, §7.6). `news-card` stays separate and uses `lockup`                                                                                                                                                                                                                                                 |
| **Shelf**                                                                                                                                                | **Keep** `shelf` (native scroll-snap, paddles, dots). embla `carousel` and `scroll-area` were declined before and are declined again                                                                                                                                                                                                                                                                                                         |
| **Ambient**                                                                                                                                              | **Merge** `hero-strip` and `ambient-background` into one client island; `hero-carousel` stays its server shell                                                                                                                                                                                                                                                                                                                               |
| **Tab bar** (phone bottom, iPad top)                                                                                                                     | **Build new** `tab-bar`: a server-rendered `<nav>` of links with `aria-current`, the glass material, `env(safe-area-inset-bottom)`, one component with a top and a bottom placement. No registry has a Base UI tab bar. It replaces `MenuBar` and its sheet drawer                                                                                                                                                                           |
| **Sidebar**                                                                                                                                              | **Keep** shadcn `sidebar`, restyled as the floating glass panel                                                                                                                                                                                                                                                                                                                                                                              |
| **Product header and ribbon**                                                                                                                            | **Keep** `hero` and `ribbon`, restyled to recipe C                                                                                                                                                                                                                                                                                                                                                                                           |
| **Search suggestions**                                                                                                                                   | **Build new** `autocomplete` on Base UI's Autocomplete (in the catalog's `@base-ui/react`), porting shadcn `combobox`'s classes. The plain GET form stays as the no-JS path. Recents are a preference                                                                                                                                                                                                                                        |
| **Get sheet / popover**                                                                                                                                  | **Build new** `responsive-popover` (popover from `md`, drawer below) beside `responsive-dialog`. The drawer uses Base UI's `snapPoints`                                                                                                                                                                                                                                                                                                      |
| **Toast**                                                                                                                                                | **Adopt** shadcn `toast` (Base UI Toast); remove the unused `sonner`. It replaces the `sr-only` "Copied" live regions too                                                                                                                                                                                                                                                                                                                    |
| **QR code** (desktop Get)                                                                                                                                | **Adopt** `@hirael/qr-code` (pure `uqr` encoder), rendered on the server so no encoder ships to the client                                                                                                                                                                                                                                                                                                                                   |
| **Install prompt**                                                                                                                                       | **Build new**, a small hook of our own (2026-12-24); the sheet is ours on `responsive-dialog`                                                                                                                                                                                                                                                                                                                                                |
| **Offline banner**                                                                                                                                       | **Build new** on shadcn `alert`                                                                                                                                                                                                                                                                                                                                                                                                              |
| **Filter chips**                                                                                                                                         | **Restyle** onto shadcn `toggle`                                                                                                                                                                                                                                                                                                                                                                                                             |
| **Segmented control**                                                                                                                                    | **Keep** `segmented`, glass track with a raised thumb; delete its dead `rows` variant; consider `radio-group` semantics                                                                                                                                                                                                                                                                                                                      |
| **Badges** (Official, Mature, Tweaked build, Needs a jailbreak, Beta, AltStore PAL only, Patreon)                                                        | **Restyle** as `badge` variants                                                                                                                                                                                                                                                                                                                                                                                                              |
| **404**                                                                                                                                                  | **Build new** `not-found.tsx` from `empty` and `lockup`                                                                                                                                                                                                                                                                                                                                                                                      |
| **Skeletons, switch, spinner, popover, dropdown-menu, tooltip, pagination, lightbox, info-grid, source-card, category-tile, version-list, share-button** | use or keep as they are, restyled through the tokens                                                                                                                                                                                                                                                                                                                                                                                         |
| **Unused and replaced**                                                                                                                                  | delete `sonner`; `command` (and `cmdk`, which pulls Radix transitively), `select`, `collapsible` and `aspect-ratio` if still unused at the end                                                                                                                                                                                                                                                                                               |

## 7. Behaviour

### 7.1 Get

The verb is **Get** for an app and **Add** for a source, everywhere. **Add** follows the same flow as Get: a sheet or
popover of stores when the store is every store, and the store's add-source link at once when one is chosen. Feather is
offered only for sources with no PAL app (§7.2).

- **Phone.** When the store is every store, Get opens a bottom sheet: "Get Delta", the stores as rows (§7.2), "Remember
  my choice", and a tinted-glass primary "Open in AltStore" (named for the chosen store). "Remember my choice" sets the
  store, with the same consequence as the picker. When a store is already chosen, Get goes straight to the Opening
  state, as today's direct link does.
- **iPad.** The same content in a popover anchored to the Get button.
- **Desktop.** A popover anchored to Get: "Get Delta on your iPhone", a QR code that opens the app's AltShelf page on
  the phone ("Scan with your iPhone camera"), then "Copy link", which copies that AltShelf page's address. The footnote
  says AltShelf never hosts apps. The canvas also draws "Download the app file" for AltServer or Sideloadly. It is
  **left out** (my call): page views don't carry the file address today, PAL apps have no file, and it would put direct
  links to tweaked or mature builds on AltShelf's own page. It can return as its own change.
- **Opening.** A toast "Opening AltStore…" with "Didn't open? Get AltStore", and a spinner in the pill.
- **Which copy of an app.** When several sources carry an app, Get uses the recommended one; "Available from" lists the
  rest, each with its own Get.
- **Get in a list** (the user, 2026-10-19: yes). Get on any lockup, shelf, search result or card starts the same flow as
  on the app page; it does not open the app page. Pages carry hundreds of rows and the budgets hold, so:
  - The row and its Get are **siblings**: the row is the link to the app page, and Get is a button beside it, never
    nested in it.
  - **One** flow component is mounted per page, not per row. A tap on any Get hands it the app's identity; it reads
    whatever the sheet needs (the recommended copy, the stores that can install it) on tap, through the existing public
    API or a server action, and shows the sheet or popover anchored to that pill.
  - The desktop QR code is still drawn on the server: the flow asks for it on open, so no encoder ships.
  - With a store chosen, the tap goes straight to the deep link and the Opening state, as on the app page.
  - The lockup's action slot renders the button; a lockup with no installable copy for the chosen store shows no Get.

### 7.2 The store: "AltShelf for every store"

The preference is ADR 0043's store: the `altshelf-store` cookie the server reads, whose values are all, AltStore PAL,
AltStore Classic and SideStore. As today, it decides both what Get opens and what the catalogue shows (every catalogue
read returns only what that store can install).

**Today's switcher stays** (the user, 2026-10-19: "I still want to keep this"). The desktop sidebar's header is
"AltShelf for every store ⌄", modelled on `apps.apple.com`'s "App Store for iPhone ⌄" platform switcher (§20.5). It
opens `store-menu`, the dropdown with a radio group, listing every store, PAL, Classic and SideStore, each with its
glyph and a check on the chosen one. The redesign keeps its words, its order and its behaviour, and changes three
things:

- **The lockup** gains the small cabinet mark before the wordmark.
- **The menu** becomes a Luma menu: 28 px, glass, rendered in the top layer (§4.2).
- **Two rows join:** Feather and LiveContainer, after SideStore, each with its own glyph.

The same switcher heads the iPad's sidebar panel. On the iPhone, where tab pages carry no logo, the same choice opens as
the picker sheet (`PhoneStorePicker`). It is reached from the store pill at the end of a page's title (the plan's
amendment 39, over the chip once planned here), from Settings, and from the Get sheet's "Remember my choice". The sheet
lists the same stores by their full names, each with one line on what Get does with it, and the selected one checked.
The words are the switcher's everywhere: "every store", never "Ask every time".

Under a product's Get button, one line says what Get will open, for example "Opens in AltStore PAL", or nothing when the
store is every store.

Today's Get (`modules/storefront/install-actions.tsx`) is a direct link when one store is chosen and opens
`action-sheet` when it is "all". The redesign keeps that logic and restyles the sheet into §7.1's. Deep links stay in
`@altshelf/core` (`addSourceLink`, `universalLink`, and the new `installLink` below).

**Feather and LiveContainer join** (the user, 2026-10-19: "yes of course"). That means:

- **The store values grow.** ADR 0043's values become all, AltStore PAL, AltStore Classic, SideStore, Feather and
  LiveContainer, through a new ADR that amends 0043.
- **`@altshelf/core` gains both clients and their deep links,** verified on a device. `core` is a published package, so
  the change needs a changeset.
- **The catalogue filter learns what each store can install,** so every catalogue read that takes the store returns the
  right apps for these two as well.
- **Copy:** the picker, the Get sheet and the guide describe each in one line.

The exact link formats and install rules are recorded below.

Read from each project's current source on 2026-10-19 (Feather is now `claration/feather`, v2.9.0; LiveContainer is
`LiveContainer/LiveContainer`, 3.8.0; SideStore `develop`; AltStore's `marketplace` and `classic` branches):

| Store            | Add a source                                                           | Install an app                               | Installs         | Caveats                                                                                                                                                                                               |
| ---------------- | ---------------------------------------------------------------------- | -------------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AltStore PAL     | `altstore-pal://source?url=<encoded feed>`                             | `altstore-pal://install?url=<encoded>`       | PAL kind         | PAL now also registers `altstore://`                                                                                                                                                                  |
| AltStore Classic | `altstore-classic://source?url=<encoded feed>` (Classic 2.2 and later) | `altstore-classic://install?url=<encoded>`   | `.ipa`           | `altstore://` is now ambiguous between the two                                                                                                                                                        |
| SideStore        | `sidestore://source?url=<encoded feed>`                                | `sidestore://install?url=<encoded>`          | `.ipa`           | unchanged                                                                                                                                                                                             |
| Feather          | `feather://source/<raw https feed URL>`                                | `feather://install/<raw https .ipa URL>`     | any https `.ipa` | The URL must be https and **not** percent-encoded. It rejects a **whole source** if any app in it has a `marketplaceID`. Install only imports the app; the reader signs it with their own certificate |
| LiveContainer    | `livecontainer://source?url=<encoded feed>` (3.8.0 and later)          | `livecontainer://install?url=<encoded .ipa>` | `.ipa`           | Lists PAL apps it cannot install; no app extensions, no remote push                                                                                                                                   |

What AltShelf does with them (my calls, from that research):

- **Catalogue filter.** Feather and LiveContainer install the `ipa` kind, like Classic and SideStore, so
  `KINDS_PER_STORE` gains two entries and the kinds model is unchanged. Feather additionally drops an app whose
  `downloadURL` is not https.
- **Get on an app.**
  - AltStore PAL, AltStore Classic and SideStore keep today's behaviour: add the source, so updates keep flowing.
  - Feather and LiveContainer get the app directly through their `install` links. A source link would land the reader on
    a list, not the app. A source holding one PAL app would also fail to load in Feather.
- **Add on a source page, and a Get that adds the source.** LiveContainer always. AltStore Classic, SideStore and
  Feather only when no app in the source has a `marketplace_id`, and AltStore PAL only when every app has one: each
  refuses the whole source otherwise (ADR 0046 names the versions this was read in). A reader whose store refuses it is
  told "Not available on …", with a switch to each store that takes it.
- **`deep-links.ts`.**
  - Gains an `installLink` builder beside `addSourceLink`.
  - Gains Feather's path-style, unencoded form.
  - AltStore Classic moves from `altstore://` to `altstore-classic://`, which only Classic 2.2 and later understands. It
    is the only way to stop a reader who has both AltStore apps landing in PAL. The guide tells Classic readers to
    update.
- **Copy.** The picker says Feather installs with the reader's own certificate, and LiveContainer runs apps inside
  itself without app extensions.

Milestone 4d's open task 16 assumes four stores and is revisited by the plan.

### 7.3 Search

On the phone, Search is its own round button beside the tab bar and opens the Search page (focused field, recents,
suggestions, category tiles). On the iPad and desktop, typing in the field opens the autocomplete panel (suggested
terms, matching categories, top hits) in the top layer; Enter goes to the results page. Results show apps as lockups
with three screenshots, then sources.

### 7.4 PWA

- **Manifest**: `app/manifest.ts` exists (standalone, `theme_color #007276`) but its only icon is the 48 px favicon. It
  gains the cabinet icon in every required size including maskable, the 180 px Apple touch icon, and a theme colour per
  scheme through the viewport export.
- **Install**: on Chromium, `beforeinstallprompt` through a hook of our own. In Safari, and in Chrome on iOS, a sheet
  with the browser's own steps. It is offered from a row on Today and in the guide, and once by itself; when it offers
  itself is the builder's call, provided it is never on a first visit and "Not now" is remembered.
- **Offline**: a service worker keeps the pages and images the reader has seen and serves them when the network is gone,
  with the offline banner and Get disabled. It keeps no search (amended 2026-12-24): what a reader looked for is only in
  their recent searches, where they can clear it. The page for what they never opened is kept in their language alone
  (amended 2026-12-27). The library is the builder's choice; a hand-rolled worker is not. A tap is never slower for the
  worker (amended 2026-12-25): the router's requests pass it by.
- **A new version** (2026-12-24): a new service worker waits, and a toast says "AltShelf has been updated" with
  "Reload", which reloads every open tab. A kept page that is behind is renewed once the network answers: it is replaced
  by itself where the reader has touched nothing, and otherwise a toast says "This page has been updated" with "Reload".
  Neither toast is on a timer, and neither comes over anything that is open.
- **Launch screens** (2026-12-24): iOS shows them only where the page has `apple-mobile-web-app-capable` as well.
- **Launch**: standalone launch shows the Today page with the tab bar, safe areas respected (`viewport-fit=cover`).

### 7.5 Navigation beyond the tabs

Spec §7.1 gives the hub Home, Apps, Sources, News and Settings. The tabs are Today, Apps, Games and Sources. The rest go
here (my call):

- **News**: a News section on Today whose "See All" leads to `/news`. A source's news stays on its source page.
- **Settings**: spec §9's sheet: appearance, language, the store, Sensitive content (Blur, Show), Notices (the dismissed
  explanations, with Reset) and About. On the iPhone and iPad it opens from a round glass button at the trailing end of
  Today's large title, where the App Store puts its account button. On the desktop it opens from the foot of the
  sidebar.
- **Footer**: desktop only, as today. Its About and GitHub links are also in the Settings sheet, so a phone reader can
  reach them.
- **Source pages** keep their own sections (home, apps, news) as in-page links on every device. On the desktop they also
  appear as a contextual group in the sidebar while the reader is inside a source.

### 7.6 Today, built from the feeds

AltShelf has no editorial team and invents nothing, so Today is chosen by rules from what publishers put in their feeds.
This follows the user's direction to look at how AltStore and the other store apps do it.

**What the store apps do** (read from their source on 2026-10-19). None has an editorial front page.

- **AltStore and SideStore** build Browse from three things:
  - "New & Updated": the ten apps with the newest version, across all sources.
  - One tile per category.
  - Five featured apps per source, sources in a random order fixed per install.
- **AltStore's source page** shows the source's five newest news items, then its `featuredApps` in feed order (the first
  five, or the first five apps if it lists none).
- **AltStore's News tab** shows every source's news, newest first; an item's colour falls back from its own tint to its
  app's, then its source's.
- **Feather** shows news only inside one source.
- **LiveContainer** shows neither news nor featured apps.

**What the feeds hold.** Measured in the published catalogue snapshot of 2026-10-18 (285 sources, 177 fetched):

- **News:** 1,189 items, 1,104 with an image and 460 linking to an app that resolves. In the last 90 days, 41 distinct
  items with an image come from 14 sources that are not mature: 32 from 9 sources with no flag, and 8 from 5 tweaked or
  jailbreak sources. One more is mature.
- **Header images:** 58 sources that are not mature have one that differs from their icon.
- **Featured apps:** only 21 sources list three or more that resolve.
- **Categories:** of 3,712 distinct apps, 3,515 are filed under `other`. Utilities has 252, games 137, entertainment 48,
  social 39, photo and video 18, lifestyle 5 and developer 2.
- **Trust:** 3 sources are official and 282 unverified, so "official first" barely ranks anything.

**Today's sections, in order:**

| Section                                          | Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Feature card** (editorial card, today variant) | The newest news item that has an image and an `appID` that resolves, from a source that is not mature, published in the last 30 days, widening to 90 if none qualifies. Pinned and future-dated items are excluded, as `news.recent()` already does. At most one item per source per week. Two of one date take turns by the day. The card shows the news image, its title and caption, and the app's lockup with **Get**; its colour is the item's tint, falling back to the app's, then the source's. |
| **Source spotlight**                             | A source that is not mature, with a header image that differs from its icon, its `featuredApps` in feed order (the first five), and **Add**, with recipe C and D colour. The qualifying sources take turns by the day, over a stable order, by slug (corrected 2026-12-23: by latest activity, an update would move the turn). It never shows the source of the picks, nor the feature's while there is another.                                                                                        |
| **New & Updated**                                | AltStore's rule: the twelve newest versions (ten until 2026-12-24, which left one app alone in a desktop's last column) across the catalogue, at most one per source; lockups with Get and their labels. It replaces "Recently updated".                                                                                                                                                                                                                                                                |
| **A source's picks** (list card, recipe D)       | A source that is not mature, neither the feature's nor the spotlight's, with three or more apps the store installs. When three or more of its `featuredApps` resolve: "Picks from <source>", the first five. When not: "Apps from <source>", its five newest, because it chose nothing (amended 2026-12-24: only one vouched-for source features three, and it had the card every day). A store's own source takes turns with the others that are vouched for.                                          |
| **Carried by the most sources**                  | As today, ranked by a fact AltShelf holds.                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| **Top sources**                                  | "Sources to start with": working ones first, and among them a store's own, then the others that are vouched for, then the rest, each by how many apps it carries, each name once and with its flags. Never a mature one. Apps shows the same list, without numbers, and with those the reader's store refuses.                                                                                                                                                                                          |
| **News**                                         | Every source's news, newest first, de-duplicated by title and date across mirror feeds, with labels. "See All" leads to `/news`.                                                                                                                                                                                                                                                                                                                                                                        |

**Vouched for first** (the maintainer's ruling, 2026-12-24). On the real catalogue the rules above chose strip games for
the picks, a month-old update for the feature and six unverified sources to start with. So the sources that are vouched
for (CONTEXT.md) are asked first for every card and for the sources to start with, and the rest only when those have no
candidate or to fill up a list. A store's own source shares the turn on the app card, the picks and the spotlight, where
alone it would stand for good; it goes first only in an order or a choice between two. It is an order and not a filter:
tweaked and jailbreak apps stay in every shelf with their labels. The feature is the newest story of its tier and takes
no turn among thirty days. Get on the card, and on the story's own page, takes the story's own copy only where that
loses the reader nothing (corrected 2026-12-25): with a store chosen, where that store can install it from the story's
source; with none, where every store that has a Get for the app elsewhere on the hub has one for this copy too.
Otherwise, and where the story's source does not say how its copy installs, it is the hub's usual Get: the recommended
copy, or the first that the store can install. Where the chosen store can install none, it stays with the story's own.
With a store chosen, a source which that store refuses (§7.2) is neither a candidate for the spotlight nor among the
sources to start with on Today, because both offer Add (2026-12-25). The picks offer Get, so they hold only the apps the
store can get from that source, by the same rules, and a source with fewer than three is no candidate: Feather signs the
apps of a source it would not add. Apps lists every source still, because no Add stands there. A story that mirrors
repeat is credited to a store's own source first, then to one that is vouched for, here and in News, no app stands on
two cards, and a card takes one source of each name.

The canvas's **story card is dropped**: nothing in the feeds supports a story. The per-category shelves that Today
carries now move to the Apps page, where they belong.

**When data is thin.** A card with no candidate is hidden, never filled with something made up. If no feature item
qualifies, the spotlight takes the feature card's place. On the Apps page a category shelf, chip or tile appears only
when the category has enough apps to fill a shelf (the threshold is the builder's), which today hides lifestyle and
developer.

**Labels and blur on Today** (the user, 2026-10-19: "blurred content only goes for the mature content"). Flags are
labels, not filters. Tweaked and jailbreak apps and sources appear on Today like any other, carrying their labels
(§7.8). Mature content appears in shelves and News blurred by `Sensitive`, unless the reader chose to show it (spec §9).
It is never picked for the feature card, the spotlight or the picks card, because a blurred hero is no hero (my call).
Blur is for mature content and nothing else.

**Images.** News and header images are third-party addresses that nobody checks after review, and the `image_health`
table is empty. A publisher could swap an image after review. That risk is accepted for launch and recorded against a
milestone (ADR 0025), not solved here.

### 7.7 Copy

Sentence case. Plain words. "Official" carries a shield in the key colour; "Community" carries no badge. A source's
labels on its copy of an app — "Tweaked build", "Needs a jailbreak", "Mature" — sit on that copy, never on the app.
Empty and no-result states say what to do next. No exclamation marks, no invented facts.

### 7.8 A category and labels for every app

The user, 2026-10-19: "we should have proper categories and labels for all".

**Categories.** In the snapshot of 2026-10-18, 3,359 of 3,711 catalogue apps are `other`, because most feeds never say.
Only 137 of those get a real category from another source that carries the same bundle ID. The rest need a fact from
outside the feeds. The App Store's lookup API, `itunes.apple.com/lookup?bundleId=…`, takes many bundle IDs in one
request and returns each one's App Store genre. It found 92 of a random 120 of the uncategorised apps (58 of 76 flagged,
33 of 44 unflagged): most tweaked apps are App Store apps. The category of each catalogue app is therefore decided at
index time, first match wins:

1. A reviewed **override** in the registry: a bundle ID and a category, changed by pull request like every other
   registry fact (ADR 0001). This is for corrections.
2. The feed's own `category`, when it is not `other`.
3. Another source's declared category for the same bundle ID.
4. The **App Store genre** for the bundle ID, mapped onto the eight categories. Some anchors: Games → games; Photo &
   Video and Graphics & Design → photo and video; Social Networking → social; Entertainment and Music → entertainment;
   Developer Tools → developer; Utilities and Productivity → utilities. The rest map to lifestyle or utilities by a
   table the builder writes and tests.
5. **Keyword rules** on the name and subtitle for what is left, for sideload-only apps the App Store has never seen (for
   example "emulator" → games; "terminal", "SSH" or "JIT" → developer).
6. Otherwise `other`, honestly.

The eight categories of `@altshelf/core` stay the contract; Apple's genres are an input, not new shelves.

**Where it runs.** The lookup is a third-party fetch, so it runs in the indexer and nowhere else. It is batched, cached
per bundle ID and refreshed about weekly, and a failed lookup leaves the previous answer in place. The feed's declared
category stays recorded as the feed said it; the decided category is a separate value that the pages read. Where the
decision came from is kept for debugging and never shown. After the first full pass, the plan records the share still
`other`.

**Labels.** Today a copy's labels are its sources' registry flags: Mature, Tweaked build, Needs a jailbreak. An app's
labels are the union of the flags of the sources that carry it (spec §9). Three more come from the app itself: Beta;
**AltStore PAL only** for an app whose only kind is PAL; and **Patreon** when the feed's `patreon` field says a pledge
unlocks the app. Labels show:

- on every lockup, as small badges under the subtitle;
- in the app and source page ribbon (spec §9's "Content");
- on each copy in "Available from".

Mature also blurs the icon, screenshots and artwork through `Sensitive`; no other label blurs anything.

Flags depend on human review, and 1,349 catalogue apps carry no flag. Two changes make labels hold for every app:

- **The feed's own `nsfw`** declaration, which the parser drops today, is kept (a `@altshelf/core` schema change, with a
  changeset). A source that declares itself `nsfw` is labelled Mature at once, because caution may follow a publisher's
  own word, and the matching registry flag is proposed in the usual pull request.
- **Flag suggestions.** When the indexer sees evidence that an unflagged source carries tweaked or mature apps, it
  proposes the flag through the registry workflow and never applies it itself (ADR 0001). One example of evidence: an
  App Store bundle ID published by someone other than the source. The builder defines the evidence rules and tests them.

### 7.9 What must keep holding

- **Localisation** (spec §18): every new string goes through the message catalogue in every shipped locale; publisher
  text is never translated; dates and numbers format through `next-intl`.
- **Accessibility:**
  - Every story has no axe violations.
  - AA contrast in both schemes, including words on glass and on artwork (white words always sit on recipe B's
    protection or recipe C's gradient).
  - A visible focus ring on glass, and touch targets of at least 44 px.
  - The tab bar is a `nav` with `aria-current`.
  - Sheets and popovers move focus in and back out.
  - The autocomplete follows Base UI's combobox semantics.
  - Text sizes stay in `rem`, so Dynamic Type works.
- **Spec §9 stays:** the Notices line under the ribbon (restyled, still shown once per label class) and a Report link on
  every app and source page.
- **Routes:** `/categories/games` redirects to `/games`; a list's order and page are its path (2026-12-24):
  `/categories/utilities/recent/2`, `/games/sources`, `/games/recent`, `/games/name`; `/apps?q=` keeps working; the
  sitemap gains `/games`, `/guide` and `/status`; Open Graph images carry the mark.
- **The public API:** `/api/v1` accepts the two new stores wherever it accepts a store.
- **Tests:** a story for every new component (`story-coverage`), and screenshot tests per page, per device class and per
  scheme (spec §15; milestone 7 owes them).

### 7.10 Speed and cost

The user, 2026-10-19: "we need pages to load as fast as possible while minimizing vercel costs".

**Measured on production that day:**

- **No page was cached.** Every page answered `private, no-store` and missed the edge cache. It was rendered in `iad1`
  (Washington) for a visitor who entered at `fra1` (Frankfurt): 0.4–0.6 s to the first byte, and 1.7 s on a cold start.
  A file served from the edge took 0.22 s on the same connection. `next.config.ts` claims the CDN caches these pages; it
  does not.
- **One Today visit made 72 renders**: the document and 71 link prefetches. A phone made 60.
- **Rendering is now the bigger cost.** From 17 September to 18 October usage came to $14.35. Rendering cost $8.05
  (function CPU, invocations, memory and origin transfer, 56 %), builds $4.69 (33 %) and image resizing $1.09. That was
  before launch, and rendering grows with every visitor.

**The decisions** (milestone 4e's Phase D, ADR 0048):

1. **Every page from the edge.**
   - The store leaves the cookie read and becomes a hidden part of the path. The proxy, or a config rewrite, maps the
     cookie onto it, and the address a reader sees never changes.
   - A page is then rendered once per address and cached at the edge until the next deployment, which happens daily. The
     API that Get reads and the share images are cached the same way.
   - A throwaway test chooses between two mechanisms: pages prerendered at build, or rendered once and cached by
     address. It also decides whether the proxy stays.
2. **Prefetch on intent.** Lists and cards prefetch when a pointer or finger heads for a link, not when it scrolls into
   view; the tab bar and sidebar keep prefetching. One Today visit makes at most eight page requests besides the
   document.
3. **Builds outside Vercel.** Production is built in GitHub Actions, in the daily index run and on pushes to `main`, and
   deployed prebuilt. Preview deployments skip pushes that change nothing under `apps/` or `packages/`.
4. **Held by tests.**
   - Conventions tests: no page reads `cookies()` or `headers()`, and every page and API response is cacheable until the
     next deployment.
   - An end-to-end test counts the requests a Today visit makes.

Success: the second request for any page is an edge hit within 50 ms of a static file on the same connection, and
rendering costs stop growing with traffic.

## 8. Brand: the cabinet

Chosen by the user on 2026-10-17 ("I think this is the one") after ten rounds. It completes §14 and milestone 7's icon,
wordmark, touch icon and Open Graph mark.

**The mark.** AltStore's real four-lobed mark, drawn as an outline — a display cabinet — with two shelves inside and app
tiles on them. On a 100-unit grid, the lobe tips at 45 units from the centre (50, 50):

- **Outline profile**, a Fourier fit to AltStore's traced shape (maximum error 0.5 px at a 117 px tip), θ measured from
  the +x axis with the lobes on the axes:
  `r(θ)/T = 0.8677 + 0.1291·cos4θ + 0.0105·cos8θ − 0.0047·cos12θ − 0.0025·cos16θ − 0.0002·cos20θ`, T = 45. Sample about
  2,900 points; the inner edge is the outer shape inset by the stroke with round joins.
- **Full mark** (60 px and up): outline 7.0; shelves at y 53 and 71, 4.4 thick, wall to wall; three tiles of 10.8 on the
  top shelf and two of 9.8 on the bottom, 2.4 apart, standing 1.5 above the shelf.
- **Small mark** (below 60 px, so the sidebar, favicons and tabs): the **same two shelves and five tiles**, heavier —
  outline 8.4, shelves at 52.5 and 70.5, 5.6 thick, tiles 12.6 (×3) and 11.4 (×2), 3.0 apart, 1.6 above. The user
  rejected a one-shelf simplification.
- Tiles are squircles with 22.37 % corners, 48 segments per quarter so the curve holds at 1024 px.

**The icon.** The mark in mint on an ink squircle: ground `oklch(0.34 0.045 208)` to `oklch(0.17 0.03 222)` top to
bottom; frame `oklch(0.93 0.075 168)`; tiles `oklch(0.85 0.095 171)`. The ink ground is deliberate: on AltStore's teal
the icon would read as an AltStore variant. Appearances: default, light, dark and tinted (one colour).

**The wordmark.** "AltShelf" in M PLUS Rounded 1c, weight 800, tracked −0.025 em (SF is not licensed for logos; M PLUS
Rounded 1c is under the OFL). It replaces today's `wordmark.tsx`, which asks for STiX's Chakra Petch through
`--font-wordmark` and never loads it. No web font is downloaded on page load for one word: the wordmark ships as
outlined SVG or as a subset vendored per §14, at the builder's choice.

**Tagline** (confirmed 2026-12-23): "Every AltStore source, on one shelf."

**Where it appears.** The desktop sidebar's store switcher (small mark at 28 px, the wordmark, "for every store ⌄"), the
iPad sidebar panel, the guide and about heroes, 404, the PWA install sheet, the offline state, the favicon and the tab
icon, the Home Screen icon, Open Graph cards and social avatars. Phone tab pages carry no logo, as the App Store app has
none.

**Production.** Per §14: generated in code from a brand module in `packages/ui/src/brand/`, rasterised by a script, and
size-guarded by a test, from the numbers above. The canvas's exports are not in the repository and are not needed.

**Trademark.** The mark derives from AltStore's. The user seeks the AltStore team's agreement before launch; this is
added to §17, the actions only the user can take.

## 9. What this supersedes

- Main spec **§20.1** (the phone and tablet chrome follow `apps.apple.com`) and **§20.5**'s phone bar and drawer:
  replaced by §4.1. The breakpoint values themselves stay.
- **§19.1**'s amendment that put the sidebar on tablets: replaced by §4.1.
- **§7.1**'s hub navigation (Home, Apps, Sources, News, Settings): replaced by the tabs and §7.5.
- **§20.2**'s one page ground per scheme at every width: replaced by one per scheme per chrome (§4.2).
- **§20.4**'s type roles "at every width": the iPhone and iPad chromes use the iOS roles of §4.2; the desktop keeps
  §20.4's.
- **§20.3** radii for cards, popovers, menus, dialogs, sheets and inputs: replaced by §4.2's geometry.
- **§20.5**'s sidebar, opaque and full height: now a floating glass panel. Its contents change as §4.1 says; the
  appearance control moves out of the sidebar foot into the Settings sheet (§7.5).
- **§14**'s open brand task: satisfied by §8.
- **§9**'s labels, which come only from reviewed registry flags: they also come from the feed's own `nsfw`, from the
  version's kind and beta state, and the indexer may propose flags (§7.8). Its blur, Notices line, Settings sheet and
  Report links stand.
- The parser's categories (`packages/core/src/categories.ts`) stay the contract, but a catalogue app's category is now
  decided by §7.8's order instead of copied from one feed.
- **ADR 0043 and ADR 0044**: the store moves from a cookie the server reads into the path, and pages are cached at the
  edge (§7.10). ADR 0048 records it. Milestone 4d's open Task 16 is taken over by milestone 4e's Phase D.
- **ADR 0042**, in the parts above (the phone chrome, the sidebar on tablets, one dark ground at every width); a new ADR
  records the redesign, amends it, and corrects its stale sentence on `3xl` and `4xl`. A second ADR records the glass
  materials against ADR 0036 if new token names prove necessary (§4.2).
- `docs/patterns/storefront-review.md`'s three review sizes (§4.1).
- `DESIGN.md`'s prose sections (Overview, Shapes, Elevation & Depth, Components) are rewritten to match, and its
  frontmatter regenerated by `pnpm design:sync`.

Everything else in §19 and §20 — the desktop's `apps.apple.com` furniture, shelf columns, type roles, the review
contract — stands.

## 10. Questions asked, and the answers

Asked of the user on 2026-10-19, after an independent builder check of this document.

1. **Today's content.** The user: "look into how AltStore and the rest of the apps do their feed … then decide". Done;
   §7.6 records what the store apps do, what the feeds hold, and the rules that follow.
2. **Get in a list row.** Answered "yes": Get starts the install flow from the row itself, as on the App Store. §7.1
   says how.
3. **Feather and LiveContainer.** Answered "yes of course": they join as stores in this redesign. §7.2 says what that
   changes.

## 11. Left to the builder

- The plan, its tasks and their order. My recommendation for §16: a new storefront document, **4e**, beside 4b and 4c
  (4d is the static catalogue), which also takes milestone 7's brand deliverables; milestone 7 keeps the STiX content
  move. The builder may place it differently, provided nothing is left off the table (ADR 0025).
- Component APIs, file names inside the rules, and which unused components to delete at the end.
- Exact motion curves and durations, within §4.4.
- When the install sheet offers itself, within §7.4.
- The offline worker's library and caching strategy, within §7.4.
- Mapping the canvas's inline SVG icons onto Hugeicons.
- Verifying §4.1's media conditions on devices.
- How to check §4.2's layering rules automatically. During the canvas work, a Playwright script swapped each glass
  element's blur for `invert(1)` and compared the result with what was behind it. It caught every broken element and is
  a good model for an end-to-end test.

## 12. Known gaps in the canvas and the data

- No desktop or iPad Games board (the Apps template applies).
- Some source descriptions in the canvas are placeholders; the real ones come from the feeds.
- Glass was verified in Chromium only. Playwright's WebKit does not draw `backdrop-filter` in screenshots, so the
  builder checks glass on a real iPhone and iPad in Safari.
- The canvas draws "Emulators" as a category; it is a shelf and a list inside Games (amended 2026-12-23).
- The registry lists `apps.altstore.io` as official but `marketplace.altstore.io` as unverified. That looks like a
  registry entry to review; it is not a redesign task.
- The local `apps/web/catalogue.db` was last fetched on 2026-09-07. Measurements here use the published snapshot of
  2026-10-18.
- Feeds give a size for 337 of 9335 screenshots. The app's page takes any other for a phone's until it comes, so a wide
  one moves the shelf as it arrives. **Milestone 8:** the indexer records the size of each screenshot when it checks it.
- A source's Apps page is searched in the sidebar's field, which a phone has not. There the list is narrowed only by an
  address that has the words already. **Milestone 8:** a phone gets a field over the list.
- **A right-to-left name inside a sentence of ours** is not kept apart from it: an Arabic app's name before "3 sources"
  can pull the number to its other side. **Milestone 8:** one helper puts U+2068 and U+2069 around such a value, and
  cards and metadata go without them.

## Appendix A: the canvas's values

The light and dark values the canvas uses, names the canvas's own. **These are reference only for the grounds and
labels**: several differ from the measured tokens in `globals.css` (separators, fills, the tertiary label, the Get
pill's tint, the dark card), and the measured tokens win (§4.2). The glass table is authoritative, because nothing like
it exists yet.

| Canvas name          | Light                              | Dark (phone and iPad)                              | Meaning                              |
| -------------------- | ---------------------------------- | -------------------------------------------------- | ------------------------------------ |
| `bg`                 | `oklch(0.9707 0.0027 286.35)`      | `oklch(0 0 0)`; desktop `oklch(0.1957 0 0)`        | page ground                          |
| `card`               | `oklch(1 0 0)`                     | `oklch(0.2393 0 0)`; desktop `oklch(1 0 0 / 0.08)` | card and row ground                  |
| `fg` / `fg2` / `fg3` | black at 88 / 56 / 32 %            | white at 92 / 64 / 36 %                            | labels                               |
| `sep`                | black at 12 %                      | white at 12 %                                      | hairlines                            |
| `fill` / `fill2`     | black at 6 / 10 %                  | white at 10 / 16 %                                 | quiet fills, inner controls in glass |
| `scrim`              | black at 32 %                      | black at 55 % (50 until 2026-12-24)                | behind sheets and dialogs            |
| `key` / `keyfg`      | `oklch(0.5 0.0888 198.88)` / white | `oklch(0.7179 0.077 172.68)` / black               | the key colour                       |
| `keytint`            | key at 12 %                        | key at 16 %                                        | the list Get pill                    |
| `veil`               | `oklch(0.95 0 0 / 0.65)`           | `oklch(0 0 0 / 0.5)`                               | recipe A                             |

On 2026-12-24 the scrim became the token `--scrim` with this table's values, behind every overlay. It dims the page and
does not blur it: the glass frosts for itself, and a phone need not blur a whole page.

Glass:

| Value           | Light                                                                                                           | Dark                                                                                                             |
| --------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| fill            | `linear-gradient(180deg, oklch(1 0 0 / 0.78), oklch(1 0 0 / 0.56))`                                             | `linear-gradient(180deg, oklch(0.36 0 0 / 0.55), oklch(0.24 0 0 / 0.45))`                                        |
| rim             | `inset 0 1px 0 oklch(1 0 0 / 0.95), inset 0 -0.5px 0 oklch(1 0 0 / 0.4), inset 0 0 0 0.5px oklch(1 0 0 / 0.55)` | `inset 0 1px 0 oklch(1 0 0 / 0.22), inset 0 -0.5px 0 oklch(1 0 0 / 0.06), inset 0 0 0 0.5px oklch(1 0 0 / 0.14)` |
| edge            | `oklch(0 0 0 / 0.07)`                                                                                           | `oklch(1 0 0 / 0.08)`                                                                                            |
| shadow          | `0 10px 30px oklch(0 0 0 / 0.1), 0 1px 3px oklch(0 0 0 / 0.06)`                                                 | `0 12px 34px oklch(0 0 0 / 0.5), 0 1px 3px oklch(0 0 0 / 0.4)`                                                   |
| blur            | `blur(22px) saturate(185%)`                                                                                     | `blur(24px) saturate(170%)`                                                                                      |
| clear fill      | `linear-gradient(180deg, oklch(1 0 0 / 0.3), oklch(1 0 0 / 0.12))`                                              | `linear-gradient(180deg, oklch(1 0 0 / 0.18), oklch(1 0 0 / 0.06))`                                              |
| tinted fill     | `linear-gradient(180deg, oklch(0.58 0.09 196), oklch(0.47 0.09 200))`                                           | `linear-gradient(180deg, oklch(0.79 0.08 172), oklch(0.68 0.08 175))`                                            |
| tinted rim      | `inset 0 1px 0 oklch(1 0 0 / 0.45), inset 0 0 0 0.5px oklch(1 0 0 / 0.25)`                                      | `inset 0 1px 0 oklch(1 0 0 / 0.5), inset 0 0 0 0.5px oklch(1 0 0 / 0.3)`                                         |
| tinted glow     | `0 6px 16px oklch(0.5 0.09 199 / 0.32)`                                                                         | `0 6px 18px oklch(0.72 0.08 173 / 0.28)`                                                                         |
| segmented thumb | `linear-gradient(180deg, oklch(1 0 0), oklch(0.97 0 0))`                                                        | `linear-gradient(180deg, oklch(0.52 0 0), oklch(0.42 0 0))`                                                      |
| card ring       | `oklch(0 0 0 / 0.05)`                                                                                           | `oklch(1 0 0 / 0.1)`                                                                                             |
| card shadow     | `0 4px 14px oklch(0 0 0 / 0.07), 0 1px 2px oklch(0 0 0 / 0.05)`                                                 | `0 4px 14px oklch(0 0 0 / 0.5), 0 1px 2px oklch(0 0 0 / 0.4)`                                                    |

Apple's own web glass, for comparison (read from `apps.apple.com` and `apple.com` on 2026-10-18):
`saturate(180–210%) blur(10–80px)`, a tint (`#f5f5f78c` light, `#26262899` dark) and an inner stroke. Ours is the same
recipe with a specular rim.
