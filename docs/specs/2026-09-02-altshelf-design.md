# AltShelf — Design Spec

- **Date:** 2026-09-02
- **Status:** approved design, awaiting spec review
- **Repo:** `github.com/STiXzoOR/altshelf` (public, MIT), under the maintainer's own account for now; the `altshelf`
  GitHub name stays free for an organisation later. This document and the milestone plans were drafted in the
  predecessor repository and moved here during milestone 1.
- **Domain:** `altshelf.app`, bought through Vercel on 2026-09-02
- **Supersedes:** nothing. `2026-09-02-m8-storefront-design.md` and `2026-09-02-m9-finish-design.md` stay the
  authoritative source of every measurement, token, motion value and markup contract for the storefront; this spec
  references them for content, layout and behaviour.

## 0. Decisions made in the design conversation

Every row was chosen by the user on 2026-09-02. The reasoning is kept so contributors understand why.

| Decision                                | Choice                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Why                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Where the list of sources comes from    | A curated registry in the repo is the only gate. Two automated feeders propose entries through pull requests: a public submit form and a weekly discovery crawler. Nothing appears on the site until a maintainer merges.                                                                                                                                                                                                                                                                      | Safety without a moderation backend; the review is a pull request.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Which sources are admitted              | All of them, including cracked-app libraries and adult sources, with trust labels, content flags, a notice dialog before entering flagged sources and apps, blurred sensitive content, and a block flag that removes a source in one deploy.                                                                                                                                                                                                                                                   | The user wants the complete picture, with informed consent instead of exclusion.                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| What happens to STiX Apps               | Its content moves into the monorepo as one source. The hub renders it like any other source. The old repository is retired but its feed URLs keep working through a mirror.                                                                                                                                                                                                                                                                                                                    | One codebase; nothing that works today breaks.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Per-source pages                        | Every source page in the hub is the storefront built in M8/M9, rendered for that source, and the same app runs standalone for a single source.                                                                                                                                                                                                                                                                                                                                                 | The user wants "the same App Store replica" for every source, and a deployable template for maintainers.                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Repo                                    | A fresh repository named `altshelf`, not a restructure of `altsource`.                                                                                                                                                                                                                                                                                                                                                                                                                         | Clean name and history; the feeds move to a domain.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Name and domain                         | AltShelf, `altshelf.app`. The repo lives at `STiXzoOR/altshelf` for now. The npm scope `@altshelf` and the GitHub name `altshelf` were free on 2026-09-02, and the domain was bought the same day.                                                                                                                                                                                                                                                                                             | A shelf is where you browse; "alt" without the AltStore mark; the UI already has shelves. Every single-word `.app` tried was taken.                                                                                                                                                                                                                                                                                                                                                                                                      |
| Licence                                 | MIT                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Frictionless for contributors; matches altsource-viewer whose dictionaries we reuse.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Framework                               | Next.js App Router with React, TypeScript, Tailwind 4, shadcn.                                                                                                                                                                                                                                                                                                                                                                                                                                 | Server rendering with cache components for tens of thousands of pages; server actions for the submit flow; shadcn is copy-in so every component bends to the App Store anatomy.                                                                                                                                                                                                                                                                                                                                                          |
| Primitive library                       | Base UI, from the start. No Radix anywhere.                                                                                                                                                                                                                                                                                                                                                                                                                                                    | shadcn's direction and the maintainer's existing monorepo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| shadcn style                            | Luma, the round and spacious style, with Hugeicons.                                                                                                                                                                                                                                                                                                                                                                                                                                            | Closest to iOS. Hugeicons is the icon set already used in M6–M9; Lucide is not used.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Package manager                         | pnpm 12                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Rust-based, current.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| TypeScript                              | 7 (native compiler)                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Speed. Tools that still need the JavaScript compiler API run TypeScript 6 as a documented per-tool fallback.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Linting and formatting                  | oxlint and oxfmt                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Speed and one config. No ESLint, no Prettier.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Data                                    | A SQLite snapshot built by the indexer and shipped with the deployment, Drizzle ORM, indexer on a GitHub Actions schedule (ADR 0044, 2026-09-07; Postgres on Neon until then).                                                                                                                                                                                                                                                                                                                 | A quarter of feeds are offline at any moment and 40 % send no CORS headers, so a server-side fetcher and a store are mandatory.                                                                                                                                                                                                                                                                                                                                                                                                          |
| Client data                             | TanStack Query for search-as-you-type and infinite lists. tRPC is not used.                                                                                                                                                                                                                                                                                                                                                                                                                    | Server components and server actions already give typed calls; the public API is plain route handlers with zod schemas.                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Forms                                   | react-hook-form through shadcn's Field components; zod parses on the server.                                                                                                                                                                                                                                                                                                                                                                                                                   | Standard, accessible, typed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Open Graph images                       | Takumi rendering ogimagecn-style components.                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Native renderer with the `next/og` API; shadcn-styled components.                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Modules                                 | No barrel files, no `index.ts`, anywhere. Every package lists modules one by one in its `exports` map; the UI package is imported per component.                                                                                                                                                                                                                                                                                                                                               | Tree shaking and code splitting; fast on phones.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| UI package                              | `packages/ui` from day one, scaffolded with shadcn's monorepo init.                                                                                                                                                                                                                                                                                                                                                                                                                            | Shared by hub and single-source mode; contributors add components with the CLI.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Dependency alignment                    | A pnpm catalog is the single version source; syncpack is not used.                                                                                                                                                                                                                                                                                                                                                                                                                             | The maintainer's existing monorepo shows the catalog does the job alone.                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Component gallery                       | Storybook 10 in the web app, stories in the UI package.                                                                                                                                                                                                                                                                                                                                                                                                                                        | Proven in the maintainer's existing monorepo; stories double as tests and as the visual-regression target.                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Dark mode                               | Class-based `.dark` through next-themes; tokens as `:root` and `.dark` pairs, M8 values verbatim.                                                                                                                                                                                                                                                                                                                                                                                              | One declaration pattern for shadcn and our tokens.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Phone sheets                            | Base UI Drawer. No vaul.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | vaul depends on Radix Dialog.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Design system document                  | `DESIGN.md` per Google's spec at the root, tokens generated from `globals.css`, linted and diffed in CI, published at `altshelf.app/design.md` with `brand.css` as Vercel does.                                                                                                                                                                                                                                                                                                                | Agents and contributors get the design system without reading code.                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Scope discipline                        | Nothing in this spec is deferred. Every item has a milestone.                                                                                                                                                                                                                                                                                                                                                                                                                                  | The user's instruction.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Nothing hand-rolled                     | Where a maintained library does a job properly, use it. Hand-write only what no library provides, or what a library would cost more in bundle than it saves in code. Dates are Day.js, colour spaces are culori, globs are picomatch, property lists are `plist`, image headers are `image-size`, class merging is `cn`. Every dependency added under this rule carries its reason in the section that introduces it.                                                                          | Transcribed colour matrices, hand-written date parsers and home-made glob-to-RegExp are unreviewable and quietly wrong; the bundle caveat is what stops it becoming an excuse to add anything. Added by the user on 2026-09-03.                                                                                                                                                                                                                                                                                                          |
| Localisation                            | `next-intl`, with a hidden `[locale]` segment: the default locale has no prefix, every other locale does. Message catalogues per locale, formatting through `next-intl`'s `Intl` wrappers, and no second formatting library in the bundle.                                                                                                                                                                                                                                                     | The catalogue already contains sources and apps written in many languages, and Next.js 16.3 exposes `params` in a way that makes a hidden-prefix segment straightforward. Added by the user on 2026-09-03; delivered in milestone 5 (§18).                                                                                                                                                                                                                                                                                               |
| Where a source was found                | `origins` enumerates every directory a source has been observed in, including the third-party aggregators the design conversation had not seen yet — `ipasearch`, `zeejb`, `luh-99`, `altsource-viewer`, `onejailbreak`, `altstore-io`, `idevicecentral`, `sidestore-docs`. Provenance only; it never affects trust or flags.                                                                                                                                                                  | The seed found 213 of its 287 sources through ipasearch alone. Collapsing those to `seed` would leave the milestone 6 crawler unable to tell a source it has already seen through a directory from a new one, so it would re-propose them every week. Added by the user on 2026-09-03 (ADR 0029).                                                                                                                                                                                                                                        |
| Where the registry lint runs            | `pnpm registry:lint`, a workspace script, rather than an `altshelf` sub-command. The lint, the schema and the loader stay in the private `@altshelf/registry`.                                                                                                                                                                                                                                                                                                                                 | `@altshelf/cli` is published and `@altshelf/registry` is not, so the published CLI cannot import it: bundling breaks declaration emit and declaring it would publish a package npm cannot install. The lint is repository tooling, not the general maintainer tool the other eleven commands are. Added by the user on 2026-09-03 (ADR 0030).                                                                                                                                                                                            |
| Fidelity                                | The App Store's design language, built natively in shadcn and Tailwind at phone, tablet and desktop sizes. The Astro site is the reference for content, layout and behaviour; it is not traced, and there is no pixel gate.                                                                                                                                                                                                                                                                    | Tracing a second implementation's pixels made `rounded-*`, control heights and spacing mean something different here from everywhere else shadcn is used, and turned the radius scale into a lookup table with one entry per component. Superseded the earlier "pixel perfect" instruction on 2026-09-03 at the user's direction.                                                                                                                                                                                                        |
| The pixel gate                          | Withdrawn. §15's screenshot threshold against the Astro site is replaced by a review contract: a story per component in both schemes at all three sizes, no axe violations, and a Playwright matrix that asserts structure rather than pixels.                                                                                                                                                                                                                                                 | Holding pixels meant holding twelve distinct radii, a 30px control height and six one-off shadows, each of which makes a shadcn name mean something different here than everywhere else. A threshold nothing can pass is not a gate. Added by the user on 2026-09-03 (ADR 0035, superseding 0026).                                                                                                                                                                                                                                       |
| The key colour                          | AltStore's teal, `#0f7e82` light and `#6fb49f` dark, not iOS system blue. Its provenance is AltStore's own asset catalog and website.                                                                                                                                                                                                                                                                                                                                                          | AltShelf is a hub over the AltStore ecosystem and should read as part of it. The teal also measures better: `#0f7e82` on white is 4.85, full AA, where `#007aff` reached only 4.02, AA-large. Added by the user on 2026-09-03 (ADR 0031).                                                                                                                                                                                                                                                                                                |
| Token names                             | shadcn's, not the iOS semantic set. Values stay the M8 measurements verbatim; only the names change. Four old tokens dissolve into Tailwind opacity modifiers. The five that were kept for concepts shadcn does not model were removed in turn by ADR 0036.                                                                                                                                                                                                                                    | Registry components read `--background`, `--muted-foreground` and `--border` directly, so mapping onto those names means they work unmodified rather than being overridden by a parallel vocabulary. Added by the user on 2026-09-03.                                                                                                                                                                                                                                                                                                    |
| Sidebar state                           | shadcn's `sidebar` is adopted, but its `sidebar_state` cookie is removed and open state goes through `use-preference` and localStorage.                                                                                                                                                                                                                                                                                                                                                        | The registry's RSC example reads that cookie in the layout, which would make every page dynamic and defeat §7.2's static shell. §7.3 already puts every other preference in localStorage. Added by the user on 2026-09-03 (ADR 0032).                                                                                                                                                                                                                                                                                                    |
| Where components live                   | `packages/ui` holds shadcn primitives, the token stylesheet and generic hooks. Every storefront component lives in `apps/web/components/storefront/`, with storefront hooks beside them, so they can use `next/image`, `next/link` and server components. `Pill` and the `pill` button variant are deleted.                                                                                                                                                                                    | A component in a package cannot use the framework, so the icon hand-rolled what `next/image` already does and every internal link reloaded the document. §7.1 already put cross-feature reusables in `components/`, and `apps/web/components.json` was already configured for the split. Luma's button base is `rounded-4xl` — 26px on a 32px control — so the registry default already is the Get pill. Added by the user on 2026-09-03 (ADR 0037).                                                                                     |
| The token vocabulary                    | `globals.css` declares shadcn's names and nothing else: the thirty-two the registry's theme declares less the five `--chart-*`, plus `--radius` and two font families. The seven of our own are removed — `--footer`, `--ribbon`, `--material`, `--tint`, `--on-tint`, `--sheet-wide` and the two type scales behind the `t-*` utilities — each onto a Tailwind or shadcn name that already meant it. Breakpoints become Tailwind's.                                                           | Every one of them made a framework word mean something local, so a contributor who knows shadcn was wrong here. The type scale looked load-bearing and was not: Tailwind's sizes are in `rem` and `font: -apple-system-body` already makes them follow Dynamic Type. Added by the user on 2026-09-03 (ADR 0036, superseding 0034).                                                                                                                                                                                                       |
| Colour notation                         | Every colour token is stored in `oklch()`, converted from the M8 measurements by culori, with a test asserting each one round-trips to the same 8-bit sRGB value.                                                                                                                                                                                                                                                                                                                              | All thirty-two measured colours round-trip losslessly at three decimals, which makes the earlier "not converted to oklch" caution unfounded. Added by the user on 2026-09-03 (ADR 0033).                                                                                                                                                                                                                                                                                                                                                 |
| Where discovery runs                    | The crawler is the root script `pnpm discover` from `@altshelf/indexer`, which also holds the GitHub App client and the pull-request body templates shared with the submit action and the health issue. `@altshelf/cli` gains no command.                                                                                                                                                                                                                                                      | The crawler needs the fetcher, the registry folder and the entry schema, all private; ADR 0030 already rules that a published package cannot depend on them and that the next repository-only command becomes a script. Added by the user on 2026-09-04 (ADR 0039).                                                                                                                                                                                                                                                                      |
| Single-source mode                      | Deferred past the public release, and its shape left open. Milestone 4 ships the source storefront at `/sources/<slug>` only; the standalone deployment — this app under an environment variable, a second app in the monorepo, or a site scaffolded by `@altshelf/cli` — is decided when it is built. The catalogue repository seam is built now regardless.                                                                                                                                  | A route group is invisible in the URL, so `(single)` and `(hub)` cannot both own `/`, and the proxy §7.9 describes has nothing to rewrite to. One repository is one build, so a standalone deployment contains the hub either way; making it genuinely absent needs a second app and a shared Next-aware package. The feature has no users yet and was forcing a milestone 5 routing decision early. Added by the user on 2026-09-03 (ADR 0038).                                                                                         |
| Publisher colour                        | Back, as a token pair. `globals.css` declares `--tint` and `--tint-foreground`, defaulting to the key colour pair, and a page sets them on the element that paints a publisher's colour from the oklch value the parser stored, with a foreground chosen to reach AA. It paints the hero of a source and an app, a feature card without artwork and a news card, and nothing else. `@theme` gains `--radius-icon`, the iOS icon mask ratio. The other six names ADR 0036 removed stay removed. | ADR 0036's own consequences named the row that lost the publisher's colour as the strongest reason to want the decision back, and the App Store is exactly that: every publisher's colour on the hero, one product everywhere else. A token pair keeps the colour inside the design system — themed, contrast-checked once, published in `brand.css` — where a literal would not be. The user lifted the ban on 2026-09-04: "fine to define custom tokens if they are for third party so we have consistency" (ADR 0040, amending 0036). |
| The App Store layout                    | Milestone 4b rebuilds the hub and every storefront page to the App Store's own anatomy, measured from `apps.apple.com` on 2026-09-04 at phone, tablet and desktop widths and mapped onto Tailwind's and shadcn's steps: a tinted product hero, the fact ribbon, Today cards, Top Charts cards, lockup columns, the Information grid, What's New, and a home that is a front rather than two shelves. §19 is the contract.                                                                      | The Astro site was a copy of the App Store made under different constraints, and building from it produced a hub the user compared against the App Store and found thin. Measuring the target directly, and building it at all three sizes with the values the framework already has, is what §0's Fidelity row always meant. Asked by the user on 2026-09-04 (ADR 0041).                                                                                                                                                                |
| The design system is the App Store's    | Milestone 4c makes `apps.apple.com`'s own scale the theme (ADR 0042, §20): its six breakpoints under Tailwind's names, its five radii, its two shadows, its ten type roles as utilities, its grounds, label alphas, dividers and materials in oklch under shadcn's names; every storefront component is rebuilt to the App Store's DOM on them, and the pages to their App Store counterparts. The key colour and the publisher pair stay AltStore's.                                          | On 2026-09-05 the user judged three review passes of measured, step-mapped fidelity as still "not the App Store": "clone the entire apps.apple.com … to every pixel", using "tailwind, shadcn and altstore's palette". Mapping each measurement onto a nearby step leaves a residue that reads as a site in the App Store's style; making the App Store's scale the theme removes the residue while every component still names a Tailwind token, so `DESIGN.md` still describes one system.                                             |
| The store is a cookie the server reads  | The reader's store — all, PAL, Classic or SideStore — is the `altshelf-store` cookie (ADR 0043, §7.3). Every catalogue read a page makes inside its boundary takes it and answers only what the store can install, so a page reflows to the store on the server: a shelf, a chin, a count or a Get with nothing to say for the store is not rendered. Nothing is hidden in CSS and no page carries a store control of its own.                                                                 | On 2026-09-07 the user chose PAL and saw seven sections of hidden rows on the home page, forty-five empty chins on News and empty shelves on every category page: "when user selects a specific store the whole app should reflect the things that that store supports and offers". What a page contains is the server's answer, and Cache Components let a cookie be read where the catalogue already is without giving up the static shell §7.3 chose localStorage to keep.                                                            |
| The catalogue ships with the deployment | The indexer writes a SQLite snapshot of the whole catalogue; the deployment carries it and every page reads it from the local filesystem (ADR 0044, §7.2). No request touches a network database, no data sits behind a Suspense boundary, and a rendered page is cached until the next deployment. Postgres and Neon leave the runtime; the indexer keeps the same file as its store between runs on a GitHub Actions schedule.                                                               | On 2026-09-07 Neon reported a 32 MB database had moved its whole 5 GB monthly allowance in four days — the same rows re-read for 12,998 distinct paths, hourly, once per store — and the user asked why apps.apple.com navigates with no skeleton. Both are one fact: a page that waits on a network database must either wait or show a placeholder. The whole catalogue is 13 MB as SQLite, built in 207 ms, and every page's reads cost under 3 ms.                                                                                   |
| The App Store on every screen           | `apps.apple.com` on a desktop, the App Store app on an iPhone and an iPad, chosen by CSS alone; Luma geometry with a Liquid Glass control layer over solid content (ADR 0045). The contract is `docs/specs/2026-10-19-redesign-design.md`.                                                                                                                                                                                                                                                     |
| Five stores                             | Feather and LiveContainer join PAL, Classic and SideStore; Classic is addressed as `altstore-classic://` (ADR 0046).                                                                                                                                                                                                                                                                                                                                                                           |
| A category and labels for every app     | The indexer decides one category per app; an app shows the labels of its recommended copy, and every other copy its own (ADR 0047).                                                                                                                                                                                                                                                                                                                                                            |
| Every page from the edge                | The store is a hidden part of the path, so a page depends on its address alone and is cached until the next deployment (ADR 0048).                                                                                                                                                                                                                                                                                                                                                             |
| The primitive library is UI SDK         | Every unstyled primitive comes from UI SDK, in place of Base UI; Radix and `vaul` stay banned (ADR 0049).                                                                                                                                                                                                                                                                                                                                                                                      |
| Six whole languages                     | AltShelf speaks six languages, each whole. A page of our words has an address in each; a publisher's has the English one (ADR 0050).                                                                                                                                                                                                                                                                                                                                                           |
| Tabs that stay                          | A tab answers the touch at once. The tabs are fetched whole and stay in the page once opened, and the tab bar outlives the page (ADR 0051).                                                                                                                                                                                                                                                                                                                                                    |
| Crawlers are not kept                   | A crawler's copy of a publisher's page is rendered per request and kept by the edge alone, and `robots.txt` asks it to read each page once, in English (ADR 0052).                                                                                                                                                                                                                                                                                                                             |
| No work plans in the repository         | The plans and their tracker are gone since the repository is public; `docs/ROADMAP.md` says what is still open (ADR 0053).                                                                                                                                                                                                                                                                                                                                                                     |

## 1. Purpose

AltShelf is the App Store for everything outside the App Store: one place to browse every public AltStore-format source,
search across them, open an app and install it through AltStore PAL, AltStore Classic or SideStore, and view any single
source as its own App Store-style storefront. It is open source, has no ads, and is built so that adding a source,
fixing a parser edge case, or porting a component is a small pull request.

Three audiences:

- **Visitors** find apps and sources, understand what they are installing, and get the right deep link for their client.
- **Source maintainers** see their source rendered beautifully, submit it in a minute, and can deploy the same
  storefront for their own domain with one click.
- **Contributors** get a repository where tooling, tests, docs and conventions make the first pull request easy.

### 1.1 Why not ipasearch.xyz

ipasearch.xyz is the closest existing thing. It indexes 212 sources into a client-side search, but it has no install
links for any client, no grouping of the same app across sources, no per-source permalinks, no NSFW or piracy labelling,
carries ads, and is not open source. AltShelf does all of those and is built to be contributed to.

### 1.2 Non-goals

- Hosting or re-signing IPAs or ADPs. AltShelf links to what the source publishes.
- User accounts. Preferences live in the browser.
- Ratings and reviews. There is no data.
- Being an AltStore source itself. STiX Apps is a source; AltShelf is a shelf.
- Localising the interface. Copy is English; feed text shows the base or English localisation when a feed carries
  several.

## 2. Facts that shape the design

From the research of 2026-09-02, kept in `docs/research/2026-09-02-source-landscape/` (report, source table, stats). Raw
feed bodies and headers (210 files, 39 MB) are kept outside this repository and enter the new repository as
`packages/core/test/fixtures/feeds/` in milestone 2.

| Fact                                                          | Value                                                                                                                        | Consequence                                        |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Distinct sources collected                                    | ~265 (287 URLs, 182 valid URLs, 170 distinct valid feeds)                                                                    | The registry seed.                                 |
| Unique bundle ids across everything                           | 2,292                                                                                                                        | Catalogue scale for the database.                  |
| Unique bundle ids in feeds that are not cracked-app libraries | ~250                                                                                                                         | The legitimate catalogue is a few hundred apps.    |
| Bundle ids in more than one feed                              | 1,030 (52 among clean feeds)                                                                                                 | "Available from N sources" is real.                |
| Largest live feed                                             | 8.7 MB, 8,857 entries, 784 unique ids                                                                                        | Feed cap 16 MB; dedupe inside a feed is mandatory. |
| Median / p90 feed size                                        | 7.4 KB / 137 KB; all feeds together 19.2 MB                                                                                  | Polling everything every half hour is trivial.     |
| Feeds without CORS headers                                    | 57 of 170                                                                                                                    | Server-side fetch is mandatory.                    |
| Feeds with trailing commas the apps accept                    | 4                                                                                                                            | Parse JSON5.                                       |
| Feeds returning HTML with status 200                          | 35                                                                                                                           | Sniff the body, never trust content type.          |
| Adult sources setting `nsfw`                                  | none                                                                                                                         | Labels live in the registry, set at review.        |
| Icon hosts                                                    | GitHub raw 662 images, imgur 108, both rate-limit hotlinking                                                                 | Images go through a cache.                         |
| Official lists                                                | Classic trusted 8, PAL trusted 54, PAL collections 24 unique, explore.alt.store directory 68 with URLs, SideStore default 20 | Discovery inputs and `origins` values.             |

Source identity is AltStore's own rule: `sourceID = normalized(sourceURL)`, meaning host, non-default port and path,
lowercased, duplicate slashes collapsed, trailing slash and leading `www.` removed, no scheme, query or fragment. Our
ids match the ids in AltStore's trusted lists. The rule is re-implemented from this description, not ported from the
AGPL client.

Deep links, verified in the clients' Info.plist and the docs:

| Client                 | Add source                                                                     | Open app                                                                           |
| ---------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| AltStore Classic       | `altstore://source?url=<encoded feed URL>`                                     | same, the app selects the bundle id from the source page                           |
| AltStore PAL           | `altstore-pal://source?url=<encoded feed URL>`                                 | same                                                                               |
| SideStore              | `sidestore://source?url=<encoded feed URL>`                                    | same                                                                               |
| Universal landing page | `https://altstore.io/source/<host><path>` and `…?app=<bundleId>[&version=<v>]` | renders an HTML page whose button is the PAL scheme, even for Classic-only sources |

Because the universal page always offers the PAL scheme, AltShelf uses the scheme links directly per client, and offers
the universal link only as the share URL.

## 3. Repository and tooling

The conventions below follow a private production monorepo the maintainer already runs on the same stack, surveyed on
2026-09-02, wherever AltShelf has the same need. Where AltShelf differs, the difference and its reason are stated in
place.

### 3.1 Workspace

```
altshelf/
  apps/web              Next.js 16.3, React 19.2; hub, per-source storefront, single-source mode; Storybook host
  packages/ui           @altshelf/ui: shadcn primitives (Luma, UI SDK, Hugeicons) + tokens + primitive stories
  packages/core         @altshelf/core: feed format; published to npm
  packages/db           @altshelf/db: Drizzle schema, Neon client, migrations
  packages/indexer      @altshelf/indexer: fetch, normalise, upsert, health
  packages/registry     @altshelf/registry: registry/sources/*.json, schema, lint, declined list
  packages/cli          @altshelf/cli: maintainer commands (today's altsource); published to npm. Index, registry lint, discover and health are workspace scripts (ADR 0030, ADR 0039)
  sources/stix          STiX Apps content tree (source.meta.json, apps/, news/, assets/, state/)
  tooling/typescript    tsconfig presets: base, nextjs, node, react-library
  tooling/vitest        shared vitest preset and setup
  lint/                 the house oxlint plugin (altshelf-style.mjs) and its tests
  docs/                 specs, plans, patterns, adr, research, security, ui-drift
  .agents/skills/       the shadcn agent skill (real directory); .claude/skills is a symlink to it
  .github/              workflows, issue forms, PR template, CODEOWNERS, FUNDING
```

Pinned at the time of writing (2026-09-02):

| Tool                                                         | Version                                                                   |
| ------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Node                                                         | 24 (`engines.node >= 24`, plus `.node-version` for Vercel and setup-node) |
| pnpm                                                         | 12.3, `packageManager` pinned with its integrity hash                     |
| Turborepo                                                    | 2.10, Vercel Remote Cache                                                 |
| TypeScript                                                   | 7.0 (6.0 as per-tool fallback)                                            |
| Next.js                                                      | 16.3                                                                      |
| React                                                        | 19.2                                                                      |
| Tailwind CSS                                                 | 4.3                                                                       |
| shadcn CLI                                                   | 4.20                                                                      |
| UI SDK (`@ui-sdk/react`)                                     | 0.1.0-beta.26, exact                                                      |
| Hugeicons (`@hugeicons/react`, `@hugeicons/core-free-icons`) | 1.1 / 4.3                                                                 |
| zod                                                          | 4.5                                                                       |
| react-hook-form                                              | 7.87                                                                      |
| TanStack Query                                               | 5.102                                                                     |
| nuqs                                                         | 2.10                                                                      |
| usehooks-ts                                                  | 3.1                                                                       |
| next-themes                                                  | 0.4                                                                       |
| Drizzle ORM / Kit                                            | 0.45 / 0.31                                                               |
| @neondatabase/serverless                                     | 1.1                                                                       |
| PGlite                                                       | 0.5                                                                       |
| json5                                                        | 2.2                                                                       |
| Takumi (`takumi-js`, `@takumi-rs/core`)                      | 2.13                                                                      |
| oxlint / oxfmt                                               | 1.81 / 0.66                                                               |
| vitest                                                       | 4.1                                                                       |
| Playwright                                                   | 1.62                                                                      |
| Testing Library React                                        | 16.3                                                                      |
| Storybook (`storybook`, `@storybook/nextjs-vite`)            | 10.6                                                                      |
| lefthook                                                     | 2.1                                                                       |
| commitlint                                                   | 21.2                                                                      |
| changesets                                                   | 3.0                                                                       |
| knip                                                         | 6.34                                                                      |
| Lighthouse CI                                                | 0.15                                                                      |
| octokit / @octokit/auth-app                                  | 5.0 / 8.3                                                                 |
| botid / @vercel/firewall                                     | 1.5 / 1.2                                                                 |

**Root `package.json`.** `private`, `engines`, the pinned `packageManager`, and thin scripts: `build`, `dev`
(`turbo run dev --filter=@altshelf/web`), `web` (`pnpm --filter @altshelf/web`, so `pnpm web add x` works), `check`
(oxlint, then oxfmt in check mode, then `turbo run typecheck --concurrency=50%`, the documented "before you claim done"
gate; linting and formatting run once at the root rather than as turbo tasks, because both tools already walk the whole
tree in one pass), `test`, `e2e`, `storybook`, `ui:add`, `ui:diff`, `registry:lint`, `index`, `discover`.

**`pnpm-workspace.yaml`** carries every pnpm setting; `.npmrc` stays empty:

- `catalog:` is the single version source. Every shared dependency is listed once there and every manifest reads
  `"react": "catalog:"`, never a literal. This replaces syncpack, which is therefore not used.
- `linkWorkspacePackages: true`.
- `minimumReleaseAge: 1440` (pnpm's default, one day) with `minimumReleaseAgeExclude` for `@altshelf/*`, `@types/*`,
  `oxlint`, `oxfmt`, `oxlint-tsgolint`, `shadcn`, and `trustLockfile: true`: the cooldown guards resolution on a
  maintainer's machine, while CI and fresh clones install the committed lockfile without re-verifying it, which a frozen
  install otherwise fails for any package younger than the cooldown.
- `trustPolicy: no-downgrade`.
- `allowBuilds`: an audited allowlist with one reason per entry (`sharp`, `@takumi-rs/core`, `@parcel/watcher`,
  `esbuild`), everything else `false`.
- `overrides` only with a comment per entry naming the advisory and the issue, and a pointer to
  `docs/security/pnpm-audit-notes.md` for advisories deliberately not overridden.

**`turbo.json`.** `ui: tui`; `globalDependencies: ["**/.env.*local", "pnpm-lock.yaml"]`; `globalEnv` for `CI`,
`NODE_ENV`, `VERCEL_ENV`. Tasks: `build` (`dependsOn: ["^build"]`, outputs `.next/**` minus `cache`, `dev`, `trace`,
`diagnostics`), `@altshelf/web#build` (`dependsOn: ["^build", "@altshelf/stix#build"]`, with the app's `env` allowlist
declared there so `turbo/no-undeclared-env-vars` is precise), `@altshelf/stix#build` (outputs
`apps/web/public/feeds/**`), `typecheck`, `build-storybook` (outputs `storybook-static/**`), and `dev` persistent. Only
`build`, `typecheck` and `build-storybook` are cached; `lint:check`, `lint:fix`, `format:check`, `format:write` and
`test` are `cache: false`, so a green is always a real green.

### 3.2 Package rules

**Nothing hand-rolled.** Where a maintained library does a job properly, use it. Write the code only when no library
provides it, or when the library would cost more in bundle than the code it replaces. The rule exists because the
alternative has a track record: transcribed colour-space matrices, a hand-written ISO date parser and a home-made
glob-to-RegExp are all things this project wrote once and then replaced, and each was subtly wrong in a way no reviewer
would have caught.

A dependency added under this rule carries, in the section that introduces it, what it does and why writing it would
have been worse. A dependency that fails the bundle test is refused with the same visibility: say which library was
considered and what it would have cost.

The bundle test applies to what ships to a browser. `@altshelf/cli` runs on a maintainer's machine and in a workflow, so
its dependency budget is generosity itself; `@altshelf/core` is bundled by the web app, so every addition there is a
considered decision recorded in §4.

1. **No barrel files.** No `index.ts`, no `index.tsx`, no file whose purpose is re-exporting. `export * from` is
   forbidden. `oxc/no-barrel-file` at threshold 0 catches re-exports natively; the house rule
   `altshelf-style/no-index-files` catches any file named `index.*` outside `node_modules`, because an index file with
   its own code is still a hub.
2. **Per-module exports.** Each package's `package.json` has an `exports` map, wildcard where the directory is the
   surface and explicit where the split is load-bearing:
   ```json
   "exports": {
     "./components/*": "./src/components/*.tsx",
     "./hooks/*": "./src/hooks/*.ts",
     "./lib/*": "./src/lib/*.ts",
     "./styles/globals.css": "./src/styles/globals.css"
   }
   ```
   `@altshelf/db` is explicit: `./client`, `./schema/sources`, `./schema/apps`, and so on, and `./test` for the PGlite
   helper. Consumers import `@altshelf/ui/components/button`, never `@altshelf/ui`.
3. **`sideEffects: false`** on every package. Where a module genuinely has one, list exactly that file, as that monorepo
   does for a locale module.
4. **Source is the artefact.** Workspace packages ship raw TypeScript through `exports` pointing at `src/`;
   `transpilePackages` in `next.config.ts` lists them. Published packages (`core`, `cli`) build with tsdown to ESM plus
   declarations at release time only.
5. **`"type": "module"`, `"version": "0.0.0"`** for private packages; ESM only.
6. **The same script block in every package**, verbatim: `typecheck` (`tsrs --pretty --noEmit`; in `web` after
   `typegen`, which writes the types of the pages) and `test`. Linting and formatting are root-level only: oxlint and
   oxfmt each walk the whole tree in one pass, so a per-package script would re-walk the same files and hide that the
   root config is the only config.
7. **Naming and imports.** Files kebab-case; hooks `use-<thing>.ts`; components one per file named after the export.
   Import order externals → workspace packages → `@/` → relative, enforced by `simple-import-sort`. Inside `apps/web`
   use `@/` for app-local imports, never relative ladders. Inside a package import other packages by their published
   specifier, never by relative path across packages.
8. **Placement in `apps/web`.** Feature code in `modules/<feature>/` (`catalog`, `sources`, `search`, `submit`,
   `settings`, `notices`, `feeds`); cross-feature reusables in `components/`; `app/` holds pages, layouts, loading,
   error and route handlers only, with `page.client.tsx` beside a page when a client half is coupled to it.
9. **Server-first.** A file is a server component unless it starts with `'use client'`, and that directive appears only
   on leaves that need state, effects or browser APIs. Never on leaf primitives in `packages/ui` unless they need hooks
   or handlers; the consumer decides the boundary.
10. **`cn()` is mandatory** for class names; no string concatenation. `lib/utils` also re-exports `cva` and
    `VariantProps` so consumers do not take their own dependency.
11. **TypeScript presets, not project references.** `tooling/typescript` publishes `base.json` (`composite: false`,
    `incremental: false`, `isolatedModules`, `moduleDetection: force`, `moduleResolution: bundler`, `module` and
    `target` esnext, `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `stableTypeOrdering`),
    `nextjs.json` (adds the `next` plugin, `jsx: preserve`, `noEmit`, `verbatimModuleSyntax`,
    `useUnknownInCatchVariables`), `node.json` and `react-library.json`. Apps and packages extend one preset and add
    only `paths` and `types`. Route types come from Next 16's generated helpers (`PageProps<'/apps/[bundleId]'>`)
    through `next typegen`; the `typedRoutes` flag is not used.
12. **Comments say why.** Every non-obvious choice in config or source carries a comment with the reason, the issue
    number, and what was tried and rejected.

### 3.3 Quality gates

| Gate                     | Tool                                                                    | Runs                                                  |
| ------------------------ | ----------------------------------------------------------------------- | ----------------------------------------------------- |
| Lint                     | oxlint, the only linter                                                 | pre-commit on staged files, CI                        |
| Format                   | oxfmt, the only formatter                                               | pre-commit, CI `--check`                              |
| Types                    | `tsrs --noEmit` per workspace via `turbo typecheck`                     | pre-push, CI                                          |
| Dead code and deps       | knip                                                                    | CI                                                    |
| Unit and component tests | vitest 4 per workspace, shared preset from `tooling/vitest`             | CI                                                    |
| Stories as tests         | Storybook addon-vitest, addon-a11y                                      | the end-to-end workflow, where a browser is installed |
| End to end and visual    | Playwright, Chromium and WebKit                                         | CI                                                    |
| Performance              | Lighthouse CI with `budgets.json`; `pnpm size:copies` on client bundles | CI                                                    |
| Conventions              | tests under `apps/web/__tests__/conventions/` (§15)                     | CI                                                    |

**`oxlint.config.ts`** at the root, over Cloudflare's preset since 2026-12-24 (`docs/patterns/code-style.md` §13). Our
own rules were ported from the maintainer's next-apps monorepo so one rule set governs both projects: seventy-odd rules,
three overrides — the Next.js rules scoped to source files, and end-to-end tests and stories exempt from
`no-empty-pattern` and `rules-of-hooks` — and the AltShelf-specific additions below. The two `vitest` rules
`valid-expect` and `require-to-throw-message` are off: they are jest-derived and do not know that vitest's `expect`
takes a second message argument. The abridged shape:

```jsonc
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["import", "react", "typescript", "unicorn", "oxc", "promise", "jsx-a11y", "nextjs", "vitest"],
  "jsPlugins": ["eslint-plugin-simple-import-sort", "eslint-plugin-turbo", "./lint/altshelf-style.mjs"],
  "categories": { "correctness": "warn", "suspicious": "warn", "perf": "warn" },
  "rules": {
    "oxc/no-barrel-file": ["error", { "threshold": 0 }],
    "simple-import-sort/imports": [
      "error",
      { "groups": [["^react", "^next", "^(?!@\\/)@?\\w", "^@altshelf(/.*|$)", "^@/(.*)$", "^\\."]] }
    ],
    "simple-import-sort/exports": "error",
    "turbo/no-undeclared-env-vars": "warn",
    "curly": ["error", "all"],
    "eqeqeq": ["warn", "always", { "null": "ignore" }],
    "require-await": "warn",
    "react/jsx-curly-brace-presence": ["error", { "props": "never", "children": "never" }],
    "altshelf-style/no-index-files": "error",
    "altshelf-style/no-object-destructuring": "error",
    "altshelf-style/no-inline-object-type": "error",
    "altshelf-style/no-lucide": "error",
    "altshelf-style/no-radix": "error",
    "altshelf-style/next-image-sizes": "error"
  }
}
```

`simple-import-sort` stays a JS plugin rather than oxfmt's sorter because it also sorts exports and specifiers. The
house plugin `lint/altshelf-style.mjs` has six rules, each with a test in `lint/__tests__/`:

- `no-index-files` — no file named `index.*` anywhere.
- `no-lucide` — any import of `lucide-react`, including re-exports and dynamic imports.
- `no-radix` — any import of `@radix-ui/*`, `radix-ui` or `vaul`.
- `next-image-sizes` — every `next/image` with `fill` or a responsive width must declare `sizes`.
- `no-object-destructuring` — destructuring needs a real default or a `...rest` filter; otherwise read fields off the
  object, so the path says where the value came from.
- `no-inline-object-type` — every object type in a parameter or return position is declared and referenced by name, so a
  caller can import and extend it instead of re-typing it.

The last two are ported from the maintainer's next-apps monorepo, where they were established, and are documented in
`docs/patterns/code-style.md`. They are errors rather than opt-in warnings because the conventions they encode predate
them and kept losing to habit: destructuring and inline object types are the overwhelming default in public React and
TypeScript, and a documentation line loses to that. Type-aware rules run through oxlint's tsgo integration.

**`.oxfmtrc.jsonc`**, the maintainer's existing config so editors and habits carry over: `printWidth: 120`,
`tabWidth: 2`, `semi: false`, `singleQuote: true`, `jsxSingleQuote: true`, `trailingComma: "none"`,
`bracketSpacing: true`, `proseWrap: "always"`, `sortPackageJson: false`,
`ignorePatterns: ["pnpm-lock.yaml", "**/AGENTS.md", "**/CLAUDE.md"]`. Tailwind class sorting is active on `clsx`, `cn`,
`cva`, `tw`, `twMerge`. Only safe fixes are ever applied automatically: `--fix`, never `--fix-suggestions`.

**vitest.** `tooling/vitest` exports a preset: jsdom for UI and app, node for packages, `globals: true`, `maxWorkers`
capped at 3 with the reason in a comment (uncapped jsdom workers starve the editor), third-party CSS imports stubbed.
Tests are not colocated: `__tests__/` mirrors the source tree in every workspace, end-to-end tests live in
`apps/web/__e2e-tests__/` with snapshots in `__e2e-tests-snapshots__/`, and reports go to root-level `test-artifacts/`
and `test-results/`. HTTP is mocked with MSW `setupServer` and handlers shared from `packages/indexer/test/msw` (the
fixture corpus served by URL); `fetch` is never mocked directly. Testing Library for components; `vi.*` only.

React Compiler is enabled (`reactCompiler: true`).

### 3.4 Git workflow

- **lefthook**, not husky plus lint-staged. One YAML, parallel jobs, and staged-file globs without stashing, so it works
  during a merge without the special case that monorepo's hook needs. `pre-commit`:
  `oxlint --fix --no-error-on-unmatched-pattern {staged_files}` then `oxfmt {staged_files}` on JS and TS files, `oxfmt`
  on JSON, Markdown, CSS and YAML, `pnpm registry:lint` when registry files are staged, and `design.md lint` when
  `DESIGN.md` is staged. `commit-msg`: commitlint. `pre-push`: `turbo typecheck --affected`. Unit tests stay in CI, not
  in hooks, for the reason that monorepo recorded: full suites in a hook time out under local load and block unrelated
  commits.
- **Conventional Commits**, enforced by commitlint (`config-conventional`). Scopes are workspace names: `web`, `ui`,
  `core`, `db`, `indexer`, `registry`, `cli`, `stix`, `docs`, `ci`, `lint`.
- **Changesets** version and changelog `@altshelf/core` and `@altshelf/cli`. Everything else is `private` and ignored. A
  pull request touching a published package needs a changeset; the bot comments when one is missing.
- **Squash merges** only, linear history, `main` protected with required checks: ci, e2e, lighthouse, and registry when
  registry files change.
- **Renovate** with grouped weekly updates, groups for Next.js, shadcn and UI SDK, Drizzle, and tooling; automerge for
  patch-level dev dependencies once CI is green; lockfile maintenance weekly. The pnpm release cooldown applies on top.

### 3.5 Repository hygiene

Root files, all present from milestone 1: `README.md`, `LICENSE` (MIT), `CONTRIBUTING.md` (five-minute local setup, how
to add a source, how to add a component, how to run the parser corpus, the `check` gate), `CODE_OF_CONDUCT.md`
(Contributor Covenant 2.1), `SECURITY.md` (contact address, takedown process), `AGENTS.md` with `CLAUDE.md` symlinked to
it, `CONTEXT.md` (domain vocabulary: source, feed, app, listing, version, kind, trust, flag, origin, canonical),
`DESIGN.md` (§8.5; also records the preset code and links the drift ledger), `.editorconfig`, `.node-version`, `.npmrc`,
`oxlint.config.ts`, `.oxfmtrc.jsonc`, `lefthook.yml`, `commitlint.config.mjs`, `renovate.json`, `turbo.json`,
`pnpm-workspace.yaml`, `knip.json`, `lighthouserc.json`, `budgets.json`, `.mcp.json` (next-devtools, shadcn and Vercel
MCP servers for contributors using agents), `.vscode/settings.json` and `.vscode/extensions.json` (oxc, Tailwind,
Playwright).

**`AGENTS.md`** exists at the root and in every package, in a fixed five-part shape: one-paragraph identity including
what the package is not; public surface, the `exports` map in prose; when to use; "before building new X, check here";
anti-patterns. The root file adds the command table, the per-workspace routing table, the twelve workspace rules, and
the pattern index. Package files extend the root rules and never duplicate them.

**`docs/patterns/`**, written as imperative rules with GOOD and BAD pairs cited from real files, read before
implementing: `code-style.md` (named signature types, and when destructuring is allowed), `index-files.md` (the barrel
ban and its reasons), `components.md` (UI SDK and shadcn, Tailwind, `cn()`, `data-slot`, React 19), `design-system.md`
(tokens, the M8 measurements, the drift ledger), `data.md` (server-first, `use cache`, tags, the repository interface),
`forms.md` (react-hook-form, zod, Field), `testing.md` (vitest, MSW, Testing Library, where tests live), `feeds.md`
(parser variants and how to add one), `registry.md` (fields, trust, flags, review checklist), `storefront-review.md`
(how a storefront component is reviewed in both schemes). Also `docs/adr/` with a template and one ADR per decision in
§0, `docs/security/pnpm-audit-notes.md`, and `docs/ui-drift/` (§8.1).

`.github/`: `CODEOWNERS`, `PULL_REQUEST_TEMPLATE.md`, `FUNDING.yml`, `SUPPORT.md`, issue forms `bug.yml`, `feature.yml`,
`source.yml` (the manual "add a source" path with the submit form's fields) and `report.yml` (report a source or app),
and the workflows in §3.6.

### 3.6 CI workflows

| Workflow           | Trigger                                               | Does                                                                                                                                                                                                                                                                                  |
| ------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ci.yml`           | pull request, push to main                            | pnpm install with cache, `turbo run lint:check format:check typecheck test build --affected`, knip, barrel and index-file ban, `pnpm size:copies`, `design.md lint`, `design.md diff` against main with a comment when `DESIGN.md` changes, `build-storybook` uploaded as an artefact |
| `e2e.yml`          | pull request, push to main                            | Postgres service container, `altshelf index --from-fixtures` to seed, build, Playwright Chromium and WebKit including visual regression against the built Storybook and the pages, upload traces and screenshots                                                                      |
| `lighthouse.yml`   | Vercel preview deployment succeeded                   | Lighthouse CI against the preview URL for `/`, `/apps`, one app page, one source page; fails on budgets                                                                                                                                                                               |
| `registry.yml`     | pull request touching `packages/registry/registry/**` | registry lint; fetches each changed source and comments name, id, app count, kind, warnings, first ten apps, flags detected                                                                                                                                                           |
| `discover.yml`     | weekly, manual                                        | the discovery crawler (§11)                                                                                                                                                                                                                                                           |
| `health.yml`       | after every index run, manual                         | opens or updates the "Sources failing for 7 days" issue (§11.3)                                                                                                                                                                                                                       |
| `release.yml`      | push to main                                          | changesets: opens the version pull request, publishes to npm with provenance on merge                                                                                                                                                                                                 |
| `stix-sync.yml`    | every 6 hours                                         | today's `sync.yml` against `sources/stix`, commits with the App identity                                                                                                                                                                                                              |
| `stix-links.yml`   | weekly                                                | today's `links.yml`                                                                                                                                                                                                                                                                   |
| `stix-release.yml` | manual                                                | today's `release.yml` (own-app pipeline)                                                                                                                                                                                                                                              |
| `mirror-feeds.yml` | Vercel production deployment succeeded                | pushes `apps/web/public/feeds/stix/` to the old repository's Pages branch (§13.4)                                                                                                                                                                                                     |
| `index.yml`        | daily, and on demand                                  | runs the indexer against the published snapshot, publishes the next one and keeps the one before beside it, then calls `health.yml`, and `deploy.yml` when it is scheduled or asked to (ADR 0044)                                                                                     |
| `deploy.yml`       | push to main, after the daily index run, manual       | builds production, deploys it to Vercel finished, and waits until the site answers with this deployment's name and catalogue (ADR 0044)                                                                                                                                               |

Previews are Vercel's Git integration: a pull request gets one for each push that changes more than documents or
workflows. Production is built by `deploy.yml` and deployed prebuilt since 2026-12-23. The repository holds no Vercel
token: an OIDC policy on Vercel trusts that workflow on `main`, to deploy this project and nothing else. The build has
none of the deployment's secrets, so `/api/health` checks them on the running site, and the workflow asks it. The build
migrates on a production deployment alone (`VERCEL_ENV`, 2026-09-07): every deployment shares one database, so a preview
was migrating production — a branch carrying a destructive migration would have applied it before anyone reviewed the
pull request. The build itself reads no database; every page's data is read when a request arrives.

## 4. Feed format package: `@altshelf/core`

Published to npm. Four runtime dependencies, each with a reason it beats writing the code:

| Dependency | For                                                                       | Why not by hand                                                                                                                                                               |
| ---------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `zod`      | the canonical schemas, and ISO 8601 validation through `z.iso.datetime()` | zod validates the calendar, not just the shape: `2026-13-45` and `2026-02-30` are refused rather than rolled forward into a confidently wrong release date                    |
| `json5`    | trailing commas and comments, which four surveyed feeds carry             | the clients accept JSON5, so we must                                                                                                                                          |
| `dayjs`    | strict parsing of the looser date shapes the corpus contains              | `customParseFormat` in strict mode requires an exact match against a declared list, which is exactly the tolerance wanted and nothing more                                    |
| `culori`   | the oklch conversions and WCAG contrast behind `readableTint`             | colour-space matrices transcribed by hand are unreviewable and silently wrong; imported through `culori/fn` with four modes registered, so only those conversions are bundled |

Nothing else. `@altshelf/core` is bundled by the web app, so a fifth dependency is a bundle decision and belongs in this
table before it belongs in a manifest.

Modules, each its own export:

| Module             | Contract                                                                                                                                                                                                                                                                                                                                           |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core/parse`       | `parseFeed(input: Uint8Array \| string, { url }): ParseResult`. Sniffs the body (BOM, leading whitespace, HTML), parses JSON5, maps every known variant to the canonical shape, and returns `{ source, apps, news, warnings }`. Never throws on a variant; throws `FeedError` with a reason code only when the body is not a feed.                 |
| `core/schema`      | zod schemas for the canonical shape: `Source`, `App`, `Version`, `News`, `Permissions`, `Screenshot`. Types inferred from them are the types the rest of the monorepo uses.                                                                                                                                                                        |
| `core/source-id`   | `normalizeSourceId(url): string` per §2. Also `slugify(name): string` for registry slugs.                                                                                                                                                                                                                                                          |
| `core/kinds`       | `versionKind(version): 'pal' \| 'ipa'`, `appKinds(app): Set<Kind>`, `sourceKind(source): 'pal' \| 'classic' \| 'mixed'`. PAL when the download URL is an ADP directory or manifest; IPA when its path or query ends in `.ipa`. A `kind` in the feed wins. `settleKinds(apps)`: a URL that names no file is PAL when its app has a `marketplaceID`. |
| `core/deep-links`  | builders for the three schemes and the universal link, per §2.                                                                                                                                                                                                                                                                                     |
| `core/permissions` | the entitlement and privacy dictionaries ported from M6 (MIT, attributed in `THIRD_PARTY.md`), plus `describeEntitlement`, `describePrivacyKey`, and the collapse rule for unknown keys from M9.                                                                                                                                                   |
| `core/validate`    | the maintainer validator from `src/lib/validate.mjs` (E01–E19, W01–W08), operating on the canonical shape.                                                                                                                                                                                                                                         |
| `core/categories`  | the documented lowercase set plus `other`; `normalizeCategory(value)` lowercases and maps synonyms.                                                                                                                                                                                                                                                |
| `core/colors`      | `parseTint('#RRGGBB' \| 'RRGGBB')`, `readableTint` from M6.                                                                                                                                                                                                                                                                                        |
| `core/dates`       | `parseFeedDate(value): Date \| null` tolerant of ISO with up to seven fractional digits, unpadded months, and plain `YYYY-MM-DD`.                                                                                                                                                                                                                  |

### 4.1 Normalisation rules

Every rule below is a test case in the corpus suite and produces a named warning when applied.

| Input                                                                                                                                                                   | Canonical                                                                                          | Warning                                     |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| App with top-level `version`, `versionDate`, `versionDescription`, `downloadURL`, `size` and no `versions[]`                                                            | one `Version` synthesised from the legacy keys                                                     | `legacy-version`                            |
| Both legacy keys and `versions[]`                                                                                                                                       | `versions[]` wins; legacy keys dropped                                                             | `legacy-and-versions`                       |
| `permissions: [{type, usageDescription}]`                                                                                                                               | mapped into `appPermissions.privacy` when the type is a privacy key, otherwise into `entitlements` | `legacy-permissions`                        |
| `screenshotURLs: [string]`                                                                                                                                              | `screenshots: [{ device: 'iphone', url }]`                                                         | `legacy-screenshots`                        |
| `screenshots` as strings, objects, mixed, or `{iphone, ipad}` dict                                                                                                      | `Screenshot[]` with `device`, `url`, optional `width`, `height`                                    | `screenshot-shape`                          |
| `marketplaceID` empty                                                                                                                                                   | none                                                                                               | none                                        |
| `marketplaceID` number                                                                                                                                                  | string                                                                                             | `marketplace-id-number`                     |
| `size` string                                                                                                                                                           | integer                                                                                            | `size-string`                               |
| `tintColor` without `#`                                                                                                                                                 | `#RRGGBB` uppercase                                                                                | `tint-no-hash`                              |
| `date` in an odd format                                                                                                                                                 | ISO string                                                                                         | `date-format`                               |
| Spaces around a `bundleIdentifier`, a `featuredApps` entry or a news `appID`                                                                                            | read without them, so two copies become one                                                        | `bundle-id-spaces`                          |
| Duplicate `bundleIdentifier` inside one feed                                                                                                                            | first occurrence kept, later ones dropped                                                          | `duplicate-bundle`                          |
| `category` capitalised or unknown                                                                                                                                       | normalised or `other`                                                                              | `category`                                  |
| A version's `kind`: `pal`, `ipa` or the older `adp`                                                                                                                     | `pal` or `ipa`; any other value is dropped                                                         | `unknown-key` for a dropped one             |
| Undocumented localisation keys (`localizedDescriptions`, `localizedSubtitles`, `localizedNames`, `_localizedDescriptions`, news `localizedTitles`, `localizedCaptions`) | kept in a `localized` bag on the entity; `base` or `en` is used for display                        | `localized-keys`                            |
| Extra unknown keys                                                                                                                                                      | dropped                                                                                            | `unknown-key:<name>` (one per distinct key) |
| Missing optional fields                                                                                                                                                 | canonical optional                                                                                 | none                                        |
| Trailing commas or comments                                                                                                                                             | parsed                                                                                             | `json5`                                     |
| Missing `identifier`                                                                                                                                                    | id computed from the fetch URL                                                                     | none                                        |
| `sourceURL` differing from the fetch URL                                                                                                                                | id computed from the fetch URL; `sourceURL` kept for display                                       | `source-url-mismatch`                       |

`parseFeed` is pure: no network, no clock. The fixture corpus in `packages/core/test/fixtures/feeds/` holds every feed
body captured on 2026-09-02, named by source id, with a `manifest.json` listing the expected kind, app count and
warnings for each. The suite asserts every fixture parses and its warnings match. Adding a newly seen variant means
adding a fixture and a rule.

## 5. Registry: `@altshelf/registry`

### 5.1 Files

`packages/registry/registry/sources/<slug>.json`, one file per source. The slug is the public path segment of the source
page. `packages/registry/registry/declined.json` lists source ids that were reviewed and refused, with a reason and
date, so the crawler never proposes them again.

```json
{
  "$schema": "../../schema/source.schema.json",
  "slug": "utm",
  "url": "https://alt.getutm.app",
  "trust": "developer",
  "flags": [],
  "origins": ["altstore-classic-trusted", "awesome-altstore"],
  "added": "2026-09-02",
  "addedBy": "seed",
  "notes": "",
  "blocked": false
}
```

| Field     | Values                                                                                                                                                                                                                                                                                                                          | Set by                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `trust`   | `official` (AltStore and SideStore themselves), `developer` (published by the app's own developer), `community` (curated multi-app source), `unverified` (not yet reviewed)                                                                                                                                                     | reviewer; submissions and discovery arrive as `unverified`                               |
| `flags`   | any of `nsfw`, `tweaked` (modified or cracked apps), `jailbreak` (jailbreak tools)                                                                                                                                                                                                                                              | reviewer; the feed's own `nsfw` is recorded as a hint in the pull request, never trusted |
| `origins` | `altstore-classic-trusted`, `altstore-pal-trusted`, `altstore-pal-collections`, `explore-directory`, `sidestore-default`, `awesome-altstore`, `github-topic`, `github-code-search`, `submission`, `seed`, `ipasearch`, `zeejb`, `luh-99`, `altsource-viewer`, `onejailbreak`, `altstore-io`, `idevicecentral`, `sidestore-docs` | crawler, submit flow, seed                                                               |
| `blocked` | boolean; with `blockedReason` and `blockedAt` when true                                                                                                                                                                                                                                                                         | reviewer                                                                                 |
| `group`   | optional; entries sharing a group render as one source with several feeds, which is how STiX's Classic and PAL feeds appear as one source                                                                                                                                                                                       | reviewer                                                                                 |

### 5.2 Lint

`pnpm registry:lint` runs in CI on every pull request and locally in the pre-commit hook for registry files. It checks
the schema, that slug, URL and normalised id are unique across the folder, that the slug is `[a-z0-9-]`, that the URL is
HTTPS, and, with `--fetch`, that the feed fetches and parses; it prints the summary the registry workflow posts as a
comment.

### 5.3 Seed

Milestone 3 seeds the registry from the research table: every URL that returned a valid feed on 2026-09-02, with `trust`
and `flags` copied from the table's columns and `origins` from its origin list. Dead URLs from official lists are added
with `blocked: false` so the indexer records their health and the health issue tracks them. Mirrors and shortlinks
collapse to one entry.

### 5.4 Loading

`registry/load` exports `loadRegistry(): RegistryEntry[]` reading the folder at build time. `pnpm registry:sync` is the
deploy step that upserts the `sources` rows from it, so a merged pull request becomes rows on the next deploy — which
merging one triggers. The cron route then takes its sources from the table rather than the folder, because a bundled
serverless function has no folder to read and shipping 285 files into it so that it could re-read them on every tick
would be worse than doing it once per deploy. `pnpm indexer:run` still reads the folder directly, since it runs where
the folder is.

## 6. Database: `@altshelf/db`

Postgres on Neon through the Vercel Marketplace integration. Drizzle schema in `db/schema/*` (one file per table, each
its own export), the client in `db/client` (`@neondatabase/serverless` HTTP driver for request-time reads, the pooled
WebSocket driver for the indexer), migrations generated by drizzle-kit and applied by a Vercel build step.

| Table          | Key                                      | Columns of note                                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sources`      | `id` (normalised id)                     | `slug`, `url`, `trust`, `flags[]`, `origins[]`, `blocked`, and fetched metadata: `name`, `subtitle`, `description`, `icon_url`, `header_url`, `tint`, `website`, `patreon_url`, `featured_apps[]`, `kind`, `app_count`, `localized jsonb`; health: `status` (`ok`, `error`, `never`), `error`, `consecutive_failures`, `next_fetch_at`, `last_fetched_at`, `last_changed_at`, `etag`, `last_modified`, `content_hash`, `bytes`, `duration_ms` |
| `apps`         | `(source_id, bundle_id)`                 | `marketplace_id`, `name`, `subtitle`, `developer`, `description`, `icon_url`, `tint`, `category`, `screenshots jsonb`, `permissions jsonb`, `beta`, `patreon jsonb`, `kinds[]`, `latest_version`, `latest_date`, `min_os`, `size`, `icon_blur`, `localized jsonb`, `search tsvector generated` over name, subtitle, developer, bundle id                                                                                                      |
| `versions`     | `(source_id, bundle_id, version, build)` | `date`, `notes`, `download_url`, `asset_urls jsonb`, `size`, `min_os`, `max_os`, `sha256`, `kind`, `position` (index in the feed, 0 is latest)                                                                                                                                                                                                                                                                                                |
| `news`         | `(source_id, identifier)`                | `date`, `title`, `caption`, `tint`, `image_url`, `url`, `app_bundle_id`, `notify`                                                                                                                                                                                                                                                                                                                                                             |
| `catalog`      | `bundle_id`                              | `canonical_source_id`, `source_ids[]`, `source_count`, `name`, `subtitle`, `developer`, `screenshots` (the canonical listing's, so a lockup has its line and a Today card its artwork without a join), `icon_url`, `tint`, `category`, `kinds[]`, `latest_date`, `flags[]` (union of the carrying sources' flags), `min_trust_rank`, `search tsvector generated` over name, subtitle, developer and bundle id                                 |
| `fetch_log`    | serial                                   | `source_id`, `at`, `status`, `http_status`, `bytes`, `duration_ms`, `warnings jsonb`, `changed`                                                                                                                                                                                                                                                                                                                                               |
| `image_health` | `url`                                    | `status`, `checked_at`, `content_type`, `width`, `height`                                                                                                                                                                                                                                                                                                                                                                                     |

Indexes: GIN on both `search` columns; `pg_trgm` GIN on `apps.name` and `catalog.name`; btree on `catalog.latest_date`,
`catalog.category`, `sources.next_fetch_at`, `apps.category`.

**Canonical listing rule.** For a bundle id carried by several sources, the canonical source is the one with the highest
trust rank (`official` > `developer` > `community` > `unverified`); ties go to a copy whose kind is known, because the
others cannot be installed from here (amended 2026-12-24), then to a source that has not gone silent (no answer in the
seven days before the run and at least two failures in a row), then to the newest latest version date, then to the
source with more apps. The app page shows the canonical listing's text and artwork and lists every carrying source with
its own version, kind and install link.

**Search.** Rewritten for the snapshot on 2026-09-07 (ADR 0044): an FTS5 match over the catalogue's names, subtitles,
developers and bundle ids, ranked by the name first — the app named by the words, then the ones whose name begins with
them — and then by `bm25` with a trust boost, unioned with a trigram similarity match on `name` above 0.3 for typos.
Filters: kind, category, source, flags, trust. Results are catalog rows, so one row per app.

Tests run on PGlite with the real migrations. A `db/test` export gives `withTestDb(fn)`.

## 7. Web app: `apps/web`

### 7.1 Routes

> The redesign, `docs/specs/2026-10-19-redesign-design.md`, amends this section. Where they differ, the redesign wins.

```
app/
  (hub)/
    page.tsx                         /                home
    apps/page.tsx                    /apps            browse and search
    apps/[bundleId]/page.tsx         /apps/<id>       canonical app page
    apps/[bundleId]/versions/page.tsx
    sources/page.tsx                 /sources         directory
    sources/[slug]/page.tsx          /sources/<slug>  the storefront for one source
    sources/[slug]/apps/page.tsx
    sources/[slug]/apps/[bundleId]/page.tsx
    sources/[slug]/apps/[bundleId]/versions/page.tsx
    sources/[slug]/news/page.tsx
    news/page.tsx                    /news
    submit/page.tsx                  /submit
    about/page.tsx                   /about           policy, trust levels, flags, contact
  (single)/                          deferred to milestone 8 — §7.9, ADR 0038
  api/v1/sources/route.ts            GET list
  api/v1/sources/[slug]/route.ts     GET one, with apps
  api/v1/apps/[bundleId]/route.ts    GET canonical plus carriers
  api/v1/search/route.ts             GET ?q= filters, pagination
  api/health/route.ts                GET, database and last index run
  opengraph-image.tsx                per route where relevant
  manifest.ts, robots.ts, sitemap.ts
public/feeds/stix/                   built from sources/stix at deploy
public/design.md, public/brand.css  copied by `design:sync` at build (§8.5)
proxy.ts                             deferred with single-source mode — §7.9, ADR 0038
```

Route groups pick the shell: `(hub)` renders the sidebar and tab bar with Home, Apps, Sources, News and Settings;
`(single)` renders Home, Apps, News and Settings exactly as today's site. Feature code lives in `modules/<feature>/` per
§3.2; `app/` holds only pages, layouts, loading, error and route handlers.

### 7.2 Rendering

Rewritten 2026-09-07 (ADR 0044). The catalogue is a SQLite file the deployment carries, opened read-only and
memory-mapped at module scope, so a page's data costs under three milliseconds and is never a reason to wait.

`cacheComponents` is off. It exists to let a page start streaming before its data answers and to cache what is slow;
with the catalogue in a local file there is nothing slow, and the only thing its boundaries still bought was the
skeleton a reader saw for a quarter of a second. There is no `use cache` around a catalogue read, no `loading.tsx`, and
no Suspense boundary over data anywhere: a page awaits its own body rather than streaming it.

A page depends on its address alone (ADR 0048, 2026-12-23). An answer that can carry an error inside a 200, which is the
router's request to one of the three pages that read a query, is kept for a minute instead. The reader's store is still
a cookie (ADR 0043), and a rewrite in `next.config.ts` turns it into a segment under `[locale]` that the reader never
sees. So each of the six choices has its own copy of a page at the edge, no `Vary` is needed, and one reader's store
cannot be served to another. No page reads `cookies()` or `headers()`. A list's order and page are part of its path
(2026-12-24): `/categories/utilities/recent/2`, and `/games/recent`.

| Route                                              | Rendered                                                                                               |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Every page its path describes                      | the first time it is asked for, then kept until the next deployment: `dynamic = 'error'`               |
| `/apps`, `/sources` and `/sources/<slug>/apps`     | per address and query, then kept at the edge by `Vercel-CDN-Cache-Control`: their state is their query |
| `/api/v1/*`, search included, and the share images | by a handler, then kept at the edge for a year by `Cache-Control`, keyed by the full address           |

Freshness is a deployment. The indexer writes a new snapshot on its schedule and the deployment that follows starts with
an empty cache, so it replaces every kept page at once. Nothing on a page is worded relative to now.

No page is enumerated in `generateStaticParams`: a render is a local read, so the first request after a deployment costs
little, and a build does not grow with the catalogue. Measured on 2026-09-07 against the built site — a click paints the
destination's heading in 111 ms with no intermediate state, where `apps.apple.com` takes 137 ms and the same page took
391 ms behind seventeen skeletons the day before.

Navigation: the tab bar and the sidebar's own destinations prefetch on sight; every other link prefetches when a
pointer, a finger or the focus reaches it. A page has no transition, on any device (amended 2026-12-24): it is there at
once. React's `ViewTransition` is around the tab bar's selection alone (§20.7).

### 7.3 Client state contract

Unchanged from M8 §4 and M9, plus sensitive content and notices:

| Preference                                                            | Storage                                                                    | Applied by                                                                                         | Markup                                                                            |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Store: `all`, `pal`, `classic`, `sidestore`                           | the `altshelf-store` cookie, a year, `SameSite=Lax` (ADR 0043, 2026-09-07) | every catalogue read inside a page's boundary takes it; the sidebar's menu writes it and refreshes | none: a shelf, a chin or a count with nothing in it for the store is not rendered |
| Appearance: system, light, dark                                       | next-themes (`attribute="class"`, `storageKey="theme"`)                    | next-themes' inline script                                                                         | `.dark`, `.light`, `color-scheme`                                                 |
| Sensitive content: blur, show                                         | `localStorage.nsfw`                                                        | inline head script sets `html[data-nsfw]`                                                          | `data-nsfw` on cards, icons, screenshots                                          |
| Notices: per label class `unverified`, `tweaked`, `jailbreak`, `nsfw` | `localStorage.notices` (JSON of dismissed classes)                         | `NoticeGate` client component after mount                                                          | none                                                                              |

The inline script is one `<script>` with an `id` in the root layout, twenty lines, no dependencies. The store left it on
2026-09-07: a preference that decides what a page contains is read on the server, where Cache Components let a cookie be
read inside the boundary the catalogue is already read in, so the shell stays static and the page reflows rather than
hiding rows in CSS.

### 7.4 Search and browse

`/apps` reads `q`, `store`, `category`, `source`, `flags`, `trust`, `sort` from the URL through nuqs, so every view is a
shareable link and the first page is server-rendered. The client search field and the infinite list use TanStack Query
(`@tanstack/react-query` 5.102) against `/api/v1/search` with a 150 ms debounce, request cancellation, and
`keepPreviousData`. The query client is created per request on the server and hydrated on the client with
`HydrationBoundary`, so the first page needs no extra fetch.

### 7.5 Images

`next/image` everywhere. `images.remotePatterns` is an allowlist of the fifty HTTPS hosts with the most of the
catalogue's artwork, generated by `images:sync` (amended 2026-12-24); `minimumCacheTTL` is 30 days;
`dangerouslyAllowSVG` stays off; SVG icons render unoptimised. Sizes are declared on every image so phones never
download desktop assets. The optimizer is the cache that shields GitHub and imgur from repeated fetches. Every image
component has an error boundary that swaps in the tinted initial tile, and the indexer's `image_health` table marks URLs
that failed a HEAD check so those render the tile without an attempt. Blur placeholders come from a 12 px thumbnail the
indexer stores for icons (`apps.icon_blur`, base64 JPEG, under 400 bytes).

### 7.6 Fonts and icons

System font stack as in M8 §3.2 with the iOS Dynamic Type rule. The STiX wordmark keeps Chakra Petch 700 through
`next/font/local` from the vendored subset, used only on the STiX source pages. The AltShelf wordmark font is chosen in
the identity milestone (§14). Icons are Hugeicons through `@hugeicons/react` with `@hugeicons/core-free-icons`, imported
per icon.

### 7.7 Metadata and Open Graph

`generateMetadata` on every page: title, description, canonical, Open Graph and Twitter cards, `themeColor` per scheme.
Every page has an Open Graph image of its own, drawn with Takumi (native on Vercel's Node runtime) in one of four
shapes: an app, a source, a list or a page, on the publisher's colour or the brand's ink, with the AltShelf mark. Mature
artwork never reaches one (redesign plan, Task 54a). `sitemap.ts` lists sources, canonical apps and news; `robots.ts`
disallows `/api/`.

### 7.8 Public API

`/api/v1/*` returns JSON validated by zod response schemas shared with the docs page at `/about#api`. Responses carry
`Cache-Control: public, s-maxage=31536000, stale-while-revalidate=86400`, which lasts until the next deployment (ADR
0048), and `Access-Control-Allow-Origin: *`. No write endpoints. Vercel's firewall limits each address before a request
reaches the site, at 120 a minute for everything under `/api` (2026-12-24): the answer is its own, status 429 in plain
text.

### 7.9 Single-source mode

**Deferred to milestone 8, past the public release. ADR 0038.** Its shape is deliberately not decided: the standalone
deployment may be this app under an environment variable, a second app in the monorepo, or a site scaffolded by
`@altshelf/cli`. The description below is what was intended when it was written and is not a specification of what will
be built.

The catalogue repository interface in `data/repository` is built regardless, because §7.2 and `docs/patterns/data.md`
require it independently: a page that builds its own query couples the interface to the schema and cannot be tested
without a database. It has one implementation, `db`; the second satisfies the interface rather than duplicating the
pages.

_As intended:_ two environment variables, `ALTSHELF_MODE=single` and `ALTSHELF_SOURCE_URL=<feed>`. In this mode there is
no database: the `(single)` group's data layer is `data/single/*`, fetching the feed under `'use cache'` with
`cacheLife('hours')` and parsing it with core, and `proxy.ts` decides which routes exist. Note that a route group is
invisible in the URL, so `(single)` and `(hub)` cannot both own `/` — whatever is built has to resolve that. The README
has a "Deploy your own" button with the two variables prefilled. Hub navigation, submit, sources and the public API are
not present in this mode.

### 7.10 Performance budgets

`budgets.json` for Lighthouse CI and `pnpm size:copies` for client bundles, checked on every pull request:

| Metric                                                                | Budget                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LCP, mobile emulation, `/`, `/apps`, app page, source page            | 20 s — a recorded measurement, not a target; see below                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| CLS                                                                   | 0.35 — recorded, not a target                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Total blocking time                                                   | 500 ms — recorded, not a target. Lighthouse warns rather than fails on it since 2026-09-04: milestone 4b's front, at sixteen hundred elements by design, measured 330 ms and 763 ms on the same code on two CI runners, and 526 ms after the health dot stopped hydrating a tooltip, the settings sheet mounted on demand and every shelf below the fold skipped its layout                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Client JavaScript per route, gzipped, excluding the framework runtime | 60 KB (measured from milestone 5, when routes exist; Turbopack's flat content-hashed chunks cannot be separated from the runtime by a glob, so a whole-bundle guard stands in — 200 KB while `apps/web` was one page, 350 KB from milestone 4, which measured 322 KB across every chunk for the framework, Base UI, thirty-four components and five routes; 450 KB from milestone 5, which measured 401 KB with `next-intl`'s client runtime, TanStack Query, nuqs, the hub's own chrome and the browse island across eleven routes — zod stays on the server, and putting it in the browser to re-validate a response the handler already validated cost 86 KB on its own; 500 KB from milestone 6, which measured 471 KB with the submit island — react-hook-form, the shared schema on `zod/mini` rather than `zod`, and the Base UI radio group, 35 KB by itself on its one route — and BotID's 2 KB client in the shell; 500 KB holds through milestone 4b, which measured 486 KB on 2026-09-04 with the App Store layout's new islands — the sidebar search, the share button, the directory's trust filter, the source's apps filter and the install sheet on a tint — across every route; 550 KB from milestone 4c, which measured 536 KB on 2026-09-05 with the App Store's sidebar menu on Base UI's Menu, the class merger that knows the eleven type roles as sizes, and the shelf's paddles and their observer across every route, and 549 KB on 2026-09-07 after the sixth pass — the search page's infinite query and cards, the submit dialog on the directory; Lighthouse's per-page script transfer in `budgets.json` and `lighthouserc.json` moved from 380 KB to 420 KB in the same milestone, which measured 387 KB on the front and 414 KB on a product page, the sidebar's menu being on every page; 575 KB from 2026-12-23, when UI SDK took Base UI's place (ADR 0049), over 544 KB measured the same day before the primitives moved; it measured 580 KB with the redesign's first tasks, and 534 KB on 2026-12-23 once the submission's schema ran on the server alone, `cn`'s tables were compiled ahead of time and UI SDK's drawer was no longer imported for a header and a footer; 575 KB holds from 2026-12-27, when `pnpm size:copies` took the place of size-limit, which cannot tell a file from the pieces the bundler now sets beside it and would count both: 548 KB without the pieces, 897 KB with them) |
| Framework runtime, gzipped                                            | as shipped by Next.js; tracked, not budgeted                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Images per above-the-fold viewport                                    | 3.4 MB — recorded, not a target                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Lighthouse accessibility category                                     | 1.0, with `color-contrast` reported as a warning; the story tests review that one rule rather than fail on it, from 2026-09-05, for the reason below                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

**Four of these are a record rather than a target, from 2026-09-04.** Until milestone 5 the Lighthouse workflow measured
`/` alone — the one page with nothing on it — so nothing else had ever been measured on a deployment. The first run
across all four pages missed LCP, CLS, total blocking time and the image budget, and the numbers were written down
rather than argued with: script transfer 311–360 KB, TBT 207–434 ms, CLS 0.32 on `/sources`, and on one app page 3.4 MB
of images behind a 14–19 s LCP. The maintainer's decision on 2026-09-04 was to record what the pages actually do rather
than trim the stack to fit a number, and to take each one on its merits afterwards.

Two of them are understood already. The images and the LCP are one finding: a publisher's screenshots are
full-resolution phone captures, and `next/image` only resizes a host its allowlist names — everything else passes
through untouched, which is the right failure but an expensive one. Milestone 5 routed the screenshots through
`next/image` so an allowlisted host is optimised; a host outside the list still is not. Script transfer is the whole
modern stack — Next, UI SDK, `next-intl`, TanStack Query, nuqs — and is tracked by `pnpm size:copies` as well.

Raising a number here is a decision with a date beside it, not a default. Each of the four is a conversation, and the
assertions stay in CI so a _regression_ against today is still visible.

The floor was 0.95 for one reason, and only one. §8.3 held two measured Apple values to a documented 3:1 floor —
`systemRed` at 3.57 and the key colour on the card tint at 4.34 — and Lighthouse scores `color-contrast` against 4.5
with no notion of `prefers-contrast: more`, so losing that one audit cost exactly 0.05.

Milestone 5 measured it against every real page: `/`, `/apps`, `/sources`, `/news`, `/about`, a canonical app page and a
source page, under mobile emulation. `color-contrast` passes on all seven — neither of the two sub-4.5 values is painted
on a route — so the floor is 1.0. The audit stays in the report as a warning as well, so a _new_ contrast failure is
visible to a reviewer even where it does not move the category score.

Milestone 4c brought the same rule to the story tests, which run axe on every story. The App Store's secondary words on
a tint are white at .56 (`--systemSecondary-onDark`), and the tint pair (ADR 0040) darkens a publisher's tint only until
white itself reaches 4.5, so no opacity below one can pass on every tint by construction. `color-contrast` is therefore
`reviewOnFail` in the Storybook a11y configuration: an element under 4.5 is listed for review in the panel rather than
failing the story, exactly as Lighthouse warns. Every other axe rule still fails a story.

The same pass found a real failure the floor had been hiding: `target-size` on the health dot, an eight-pixel touch
target on a phone. It is fixed, and at 1.0 a regression like it fails the build rather than costing four hundredths of a
point nobody reads.

Vercel Speed Insights and Analytics are installed for field data.

### 7.11 PWA and accessibility

The M8 §2.3 head, manifest and touch icon carry over, with `manifest.ts` and the AltShelf icon. Accessibility rules from
M6, M8 and M9 stay binding: skip link, visible focus, ARIA tabs and dialogs, reduced motion, `aria-live` for filters and
search counts, increased contrast and reduced transparency media queries. axe runs in component tests and Playwright.

### 7.12 Component gallery

Storybook (§8.4) is the gallery: every UI and storefront component in both schemes with representative data, the
Playwright visual-regression target, and the review surface for design pull requests. Nothing gallery-related ships in
the production app.

## 8. UI package: `@altshelf/ui`

### 8.1 Scaffold and drift control

`pnpm dlx shadcn@latest init --monorepo --template next --base base-ui --preset <code>`, where the code is generated at
ui.shadcn.com/create with: style Luma, base library Base UI, icon library Hugeicons, base colour zinc, radius default,
fonts system, translucent menus. The code is **`b1tfN9rG6`**, recorded in `DESIGN.md` and re-applied with
`pnpm ui:preset`. It is deliberately **not** written into either `components.json`: shadcn validates that file strictly,
and a single key outside its schema invalidates the whole config, so `pnpm ui:add` and `pnpm ui:diff` fail with nothing
but "Invalid configuration found" while `pnpm check` stays green. A conventions test pins the key set. `--only theme` is
load-bearing: the preset carries `font: inter`, and applying it would replace the system stack that
`font: -apple-system-body` needs in order to follow the reader's chosen text size (§8.3). After init, the font
declarations in `globals.css` are rewritten to the literal system stack, because `@theme inline` cannot resolve runtime
variables.

The preset's own colour values do not survive: §8.3's measured tokens overwrite them, including its cyan `--primary`,
which becomes the AltStore teal key colour. What the preset contributes durably is the Luma structure, the translucent
menu treatment, and the zinc grey ramp — closer to iOS greys like `rgba(60, 60, 67, 0.6)` than pure neutral is. Its
`radius: default` is live: §8.3 keeps shadcn's derivation rather than replacing it.

`packages/ui/components.json`:

```jsonc
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "base-luma",
  "rsc": true,
  "tsx": true,
  "tailwind": { "config": "", "css": "./src/styles/globals.css", "baseColor": "neutral", "cssVariables": true },
  "iconLibrary": "hugeicons",
  "rtl": true,
  "aliases": {
    "components": "@altshelf/ui/components",
    "ui": "@altshelf/ui/components",
    "utils": "@altshelf/ui/lib/utils",
    "lib": "@altshelf/ui/lib",
    "hooks": "@altshelf/ui/hooks"
  },
  "registries": { "@ogimagecn": "<the ogimagecn registry URL from its docs>" }
}
```

`apps/web/components.json` mirrors it with the same `style`, `iconLibrary` and `baseColor`, aliases pointing at the
package, and `tailwind.css` at `../../packages/ui/src/styles/globals.css`. Every registry namespace lives in the one
`registries` object; a second `registries` key in the same file is valid JSON but last-one-wins and silently shadows the
first.

Components are added only through the CLI and only into `packages/ui`, run inside the package or with `-c packages/ui`
from the root, with `pnpm dlx` rather than `npx`: `--view` to read the canonical implementation before adopting,
`--diff` to see drift on an existing component, `--dry-run` in pull requests that touch `src/components/`. Two artefacts
keep drift honest: `packages/ui/.shadcn-baseline.json`, a committed `shadcn info --json` snapshot refreshed whenever a
component is added, removed or upgraded, with the `resolvedPaths` block stripped because it holds absolute local paths
and the repository is public; and `docs/ui-drift/<component>.md`, one file per customised component recording every
intentional deviation from the registry with file, line and reason, with `docs/ui-drift/README.md` as the master ledger.
Before accepting anything `--diff` proposes, check the ledger.

### 8.2 Components

shadcn components installed at milestone 4, each at `components/<name>`: `button`, `dialog`, `alert-dialog`, `drawer`
(UI SDK's Drawer: swipe-to-dismiss, snap points, nested stacking), `sheet`, `popover`, `tooltip`, `tabs`,
`toggle-group`, `switch`, `checkbox`, `radio-group`, `select`, `input`, `textarea`, `field`, `label`, `badge`,
`skeleton`, `scroll-area`, `separator`, `command`, `avatar`, `collapsible`, `sonner`, and eight the first draft of this
section missed, each of which replaces markup milestone 4 would otherwise hand-write: `sidebar` (provider, rail,
collapsible groups, `SidebarMenuBadge`, `SidebarMenuSub`, `SidebarMenuSkeleton`, and the phone off-canvas variant),
`item` (the media-object row behind `app-row` and `source-card`; its `render` prop makes the row _be_ the link, so there
is no nested anchor), `empty` (behind `empty-state`), `input-group` (behind `search-field`), `button-group` (behind
`filter-bar`), `toggle` (under `toggle-group` for the segmented controls), `spinner` and `direction` — the last because
`components.json` declares `"rtl": true`. Every component carries `data-slot` attributes. Vendored non-registry
components, if any, state provenance and licence in the file header and in `AGENTS.md`.

Three registry items are deliberately **not** used, recorded in `docs/ui-drift/README.md` so no one adopts them later by
reflex. `carousel` is embla, which replaces native `scroll-snap` with transforms: that changes iOS momentum, and the
momentum _is_ the affordance a shelf provides. `scroll-area` is installed for the panes that want a custom scrollbar but
is not used for `shelf` or `screenshots`, for the same reason. `@coss/segmented-control` — the one third-party hit
across 292 registries and 2,679 items — is a class bundle at `h-8.5 rounded-lg bg-muted` that would be overridden on
every value, against a measured control of 2 px padding, 9 px radius and 28 px segments.

Every third-party registry other than the nine built on Base UI ships Radix or `vaul` components and is therefore barred
by §3's `no-radix` rule rather than by preference.

One scrim: `lib/overlay` exports `OVERLAY_CLASSNAME`, used by `dialog`, `alert-dialog`, `drawer` and `sheet`, and pinned
by a convention test, so a dialog opened after a drawer never reads as a different product. Since 2026-12-24 its colour
is the token `--scrim`, black at 32 % and 55 % in dark, and it dims the page without blurring it.

Hooks at `hooks/<name>`: `use-mobile` exporting `useIsMobile` (`(max-width: 639.98px)`), `useIsTablet` (`640px` to
`1023.98px`) and `useIsBelowDesktop` (`(max-width: 1023.98px)`), three non-overlapping ranges, with the reason recorded
that a drawer is a phone affordance and an iPad in portrait is 768 px; `use-prefers-reduced-motion`;
`use-scroll-collapse` (the M8 large-title observer); `use-store` and `use-preference` (localStorage-backed through
usehooks-ts `useLocalStorage` with `initializeWithValue: false`); `use-tab-bar-hide`; `use-copy`; `use-share`.
usehooks-ts is used directly at call sites otherwise; the breakpoint module is the only wrapper. Where a usehooks-ts
hook is deliberately not used, the reason is written beside the replacement.

**Responsive modal family** at `components/responsive-dialog` and `components/responsive-alert-dialog`, ported from the
maintainer's existing monorepo. One tree for the caller; one UI SDK Dialog, centred at 640 px and above and presented as
a sheet below (`presentation`, ADR 0049). Every part (`Content`, `Header`, `Title`, `Description`, `Body`, `Footer`,
`Trigger`, `Close`) wears its shell's look and adds nothing; Title and Description must come from the wrappers because a
dialog is named by UI SDK's own parts. A `DialogStateProvider` wraps both shells so a child closes the modal through
`useDialogContext()` without knowing its shell. A shell-stack context accumulates `open` across every enclosing
responsive shell, plain and alert both, and the content shows its own backdrop when none of them is open, because a
nested popup draws none (`OVERLAY_CLASSNAME`) and a swap flow would otherwise open undimmed. The drawer branch sets
`--drawer-content-max-height: 92dvh` as a variable the primitive reads, not an overriding class. `Content` sets no
width; a dialog that wants one says so in its own `className` with `sm:max-w-*`, which is inert in the drawer's range.
`Footer` adds `flex-col-reverse` on the drawer so buttons stack in the same order in both shells. `Close` routes through
the shared context. An open one keeps the shell it opened in, whatever the screen becomes meanwhile. The sheet's motion
is UI SDK's, a spring that follows the finger.

Storefront components live in `apps/web/components/storefront/<name>` (ADR 0037), not in the package: they use
`next/image`, `next/link` and server rendering, none of which a component inside `packages/ui` can reach. The Astro
components are the reference for content, layout and behaviour only — ADR 0035 — so none of them is a transcription.

Thirty-four at milestone 4, and `apps/web/__tests__/conventions/story-coverage.test.ts` holds the count to the number of
stories; §19.6 adds eight and reworks nine for the App Store layout. Milestone 4's set: `action-sheet`, `app-icon`,
`app-row`, `available-from`, `category-chip`, `empty-state`, `feature-card`, `filter-bar`, `footer`, `health-dot`,
`lightbox`, `nav-bar`, `news-card`, `notice-gate`, `permissions`, `report-link`, `ribbon`, `screenshots`,
`search-field`, `section-header`, `segmented`, `sensitive`, `settings-sheet`, `shelf`, `sidebar`, `source-card`,
`source-icon`, `source-url-chip`, `store-switch`, `tab-bar`, `text`, `theme-toggle`, `trust-badge`. The last has gone
since: the name is drawn, by `packages/ui/src/brand/wordmark.tsx`.

**Three components the first draft named do not exist**, and the reason is the same each time: the registry already had
them. `pill` was `Button` — Luma's base is `rounded-4xl`, 26px on a 32px control, so the default variant already is the
App Store's Get pill. `sheet` was the responsive dialog family's own header, body and footer with a border written over
them. `notice-dialog` was `confirm-dialog` with its props passed straight through. A component that adds a name and
nothing else is a component to delete.

### 8.3 Tokens

`styles/globals.css` is one file, in this order: `@import 'tailwindcss'`, `@import 'tw-animate-css'`,
`@import 'shadcn/tailwind.css'` (load-bearing: it declares the `data-*` custom variants the components use, and the
`scroll-fade` and `no-scrollbar` utilities the storefront composes with), `@custom-variant dark (&:is(.dark *))`,
`:root`, `.dark`, the scheme overrides for desktop grounds and `prefers-contrast: more`, the Dynamic Type `@supports`
block, `@theme`, `@theme inline`, `@layer base`, and the pointer rule. It declares no `@utility` of its own.

**The vocabulary is shadcn's and holds nothing else** (ADR 0036). shadcn's theme declares thirty-two names plus
`--radius`; this file declares those, less the five `--chart-*` because AltShelf renders no charts. Seven names of our
own were removed, each onto something that already meant it: `--footer` to `bg-muted`, `--ribbon` to
`text-muted-foreground`, `--material` to `bg-background/80` with `backdrop-blur-xl`, `--sheet-wide` to a `max-w-*` step,
`--tint` and `--on-tint` to `--card` and `--primary`, and the two type scales to Tailwind's `text-*`. `@theme` carries
one font family, `--font-sans`, because a family is what that block is for and a size, a shadow, an easing or a
breakpoint is a scale the framework already ships.

**Two exceptions, both from 2026-09-04 and both in §19.5 (ADR 0040).** `--tint` and `--tint-foreground` return as the
one pair a publisher's colour flows through, defaulting to the key colour pair; and `@theme` gains `--radius-icon`, the
iOS icon mask ratio, because it is a ratio of the element and has no expression on a pixel scale. `stylesheet.test.ts`
names all three as the exception so a fourth is still a decision.

**Radius is derived, not declared.** One `--radius`, with shadcn's `calc()` chain in `@theme inline` exactly as the Luma
preset ships it. An earlier draft wrote out five bespoke steps traced off the reference, which covered four of that
sheet's twelve radii and made `rounded-lg` mean something different here from everywhere else shadcn is used. The pill
is not on the scale at all: `rounded-full` already means a fully rounded end. A test asserts every `--radius-*` step
derives from `--radius`, and that no `border-radius` or `box-shadow` literal appears in the stylesheet.

**Type is Tailwind's scale.** There is no `--fs-*`/`--lh-*` triple and there are no `t-*` utilities. Dynamic Type is
honoured by one declaration — `html { font: -apple-system-body }` inside the `@supports` guard — which makes the root
font follow the reader's chosen text size; every Tailwind size is in `rem`, so the whole interface scales with it. That
is what the hand-built scales were for, and it is the reason they could go.

Dark mode is class-based, applied by next-themes with `attribute="class"`, and tokens are written as `:root` and `.dark`
pairs. The `light-dark()` function from M8 is not carried over, so shadcn's variables and ours are declared the same way
and contributors learn one pattern; `color-scheme` is still set on `:root` and `.dark` so form controls and scrollbars
follow. The token **values** are the M8 §3 measurements, converted to `oklch()` by culori and guarded by a test that
asserts every token round-trips to the 8-bit sRGB value it was measured as — all of them do, losslessly (ADR 0033). The
round-trip test is what makes the conversion safe to rely on rather than hope for. Breakpoints are Tailwind's own: 640,
768, 1024, 1280 and 1536, which is also where `docs/patterns/storefront-review.md` draws its three sizes.

The token **names**, unlike the values, are shadcn's. The iOS semantic names are retired, so registry components read
the tokens they already expect instead of being overridden: `--page` becomes `--background`, `--label` `--foreground`,
`--label-2` `--muted-foreground`, `--surface` `--card`, `--surface-2` `--muted`, `--fill` `--secondary`, `--separator`
`--border`, `--key` `--primary`, `--red` `--destructive`; `--sidebar` and `--sidebar-selected` already match shadcn's
`--sidebar` and `--sidebar-accent`. Four of the old tokens dissolve into Tailwind opacity modifiers, because they were
always one base colour at different alphas: `--label-3` is `--muted-foreground/50` (0.6 × 0.5 = 0.3), `--label-4` is
`--muted-foreground/30` (0.6 × 0.3 = 0.18), and `--fill-2` is `--secondary/80` (0.2 × 0.8 = 0.16).

`--label-divider` looked like an exception and is not. It appears in exactly two places — the border of the desktop
search field and the sidebar's right edge — which is what shadcn's `--input` and `--sidebar-border` already mean, so it
becomes both and disappears as a name. `--key` becomes `--ring` for the same reason: the focus outline was already the
key colour.

The key colour is AltStore's teal — `#0f7e82` light, `#6fb49f` dark — not iOS system blue. ADR 0031 carries the
provenance and the contrast measurements.

The pointer rule is ported and scoped narrowly
(`button:not(:disabled), [role='button']:not(:disabled) { cursor: pointer }`) and pinned by a test. The app's own
`styles/globals.css` opens with a bare `@layer` statement pinning the cascade order before any `@import`.

**Token contrast** is enforced by a test. This section's first draft asked for "every foreground on every ground passes
AA in both schemes" and could not have it, because it also required Apple's measured values verbatim and three of them
do not reach 4.5:1. ADR 0035 removed the reason to hold them, and the secondary label was the one that mattered: it now
runs at alpha 0.75 in light rather than Apple's 0.6, scoring 5.15 on the page and 4.82 on the grouped surface against
3.44 and 3.29 before. The dark scheme was already past AA at 0.6 and is unchanged. The contract is:

- Primary text, secondary labels, interactive foregrounds and every on-colour pair reach AA. Those values are ours to
  choose, and where one failed it was changed: white on the dark key colour scored 2.41, so `--primary-foreground`
  inverts to black in dark, at 8.71.
- Two measured values are still held to a 3:1 floor and enumerated one by one in the test with their reasons, because
  both are colours rather than alphas: `systemRed` at 3.57, and the key colour over the grouped-surface tint at 4.34 — a
  0.16 shortfall caused by the ground, which darkening the teal to close would take off AltStore brand.
- `prefers-contrast: more` lifts the secondary label further still, which is what a reader who asked for more contrast
  actually gets, and is asserted so the remaining deviations cannot quietly become permanent.

### 8.4 Storybook

Storybook 10.6 with `@storybook/nextjs-vite`, hosted in `apps/web/.storybook/` because storefront components use
`next/link` and `next/image`, with addon-a11y, addon-docs, addon-themes (light and dark) and addon-vitest. Stories are
not colocated and live in two trees the config globs together: `apps/web/stories/**` for the storefront components and
`packages/ui/stories/**` for the primitives, one per component with representative data from
`@altshelf/constants/test-support/catalog`, and run as tests in CI with axe at error level. `build-storybook` is cached
by Turborepo and its output is the visual-regression target for Playwright. Storybook is the component gallery a
contributor opens before building; there is no separate gallery route in the app.

### 8.5 DESIGN.md

`DESIGN.md` at the repository root follows Google's DESIGN.md specification (`google-labs-code/design.md`, spec version
alpha, CLI `@google/design.md` 0.4): YAML frontmatter with machine-readable tokens and a Markdown body with the
reasoning. It is what an agent or a contributor reads before touching any interface, and `AGENTS.md` names it as
required reading for UI work, the way Vercel's agents load its public design.md before building a page.

**Frontmatter.** `name: AltShelf`, `description`, and the tokens: `colors` (the light-scheme values of the iOS semantic
set from M8 §3.1 with the shadcn names they map to: background, foreground, card, muted, accent, border, ring, primary,
destructive, and the AltShelf key colour, AltStore teal `#0f7e82` light and `#6fb49f` dark), `typography` (both scales
as `phone-*` and `desktop-*` entries for large-title, title-1, title-2, title-3, headline, body, callout, subhead,
footnote and caption, each with family, size, weight and line height), `spacing` (the 4-based scale plus the measured
gutters of 25, 25 and 40 px), `rounded` (xs 5, sm 9, md 12, lg 17, xl 24, pill 1000 px), and `components` (pill,
get-pill, app-row, feature-card, news-card, ribbon, menu-bar, sidebar-row, sheet, action-sheet, source-card,
trust-badge, notice-dialog) as token references.

The frontmatter is generated, never hand-edited: `pnpm design:sync` runs `packages/ui/scripts/design-md.ts`, which reads
`globals.css` (canonical, §8.3) and rewrites the frontmatter block. A test asserts the committed frontmatter equals the
generated one, so tokens and document cannot disagree. Dark-scheme values live in the body's Colors table because the
spec has no theme modes.

**Body**, in the spec's recommended order plus our own headings, which the linter preserves:

| Section           | Holds                                                                                                                                                                                                                                                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Overview          | Two paragraphs: App Store on desktop, AltStore on phones, Luma's softness, one key colour, the STiX source as an example of a source brand inside the shelf                                                                                                                                                              |
| Colors            | Light and dark tables, which token means which surface, increased-contrast and reduced-transparency variants                                                                                                                                                                                                             |
| Typography        | Both scales and when each applies, Dynamic Type, `text-wrap` rules, tabular numbers                                                                                                                                                                                                                                      |
| Layout            | Breakpoints, gutters, content max width, the 260 px sidebar, shelf geometry, safe areas                                                                                                                                                                                                                                  |
| Elevation & Depth | Shadows, materials and blur values, why dark mode has almost none                                                                                                                                                                                                                                                        |
| Shapes            | Radii, the 23 % icon radius, the 50 % source icon, the hero icon border                                                                                                                                                                                                                                                  |
| Motion            | Easings, durations, the press state, the sheet contract, reduced motion                                                                                                                                                                                                                                                  |
| Components        | Every component in §8.2: anatomy, the reference it was measured from, its story                                                                                                                                                                                                                                          |
| Copy and voice    | Sentence case; App Store vocabulary (Get, Add, Share, What's New, Information); nothing technical on screen: no bundle ids, file names, JSON, hashes or build numbers; how notices, trust levels and flags are worded                                                                                                    |
| Composition       | One job per screen; hero, then evidence, then action; when a shelf, a river or a grid; empty, loading and error states                                                                                                                                                                                                   |
| Anti-patterns     | A numbered list an agent can check itself against: cards inside cards, a second accent, arbitrary Tailwind values, Lucide or Radix, gradients or glass on every surface, a centred dialog on a phone, a sheet without the iOS curve, a token this repository invented, an image without `sizes`, an identifier on screen |
| Do's and Don'ts   | The short form of everything above                                                                                                                                                                                                                                                                                       |

**Tooling.** `npx @google/design.md lint DESIGN.md` runs in the pre-commit hook when the file is staged and in `ci.yml`.
`design.md diff` against `main` runs on pull requests that touch the file, posts token-level changes as a comment, and
fails when the file gains errors or warnings. `design.md export --format dtcg` produces `packages/ui/tokens.dtcg.json`
for tools that read the Design Tokens format; it is generated, committed and drift-tested like the frontmatter.

**Published.** Following Vercel's practice of a public design.md, the build copies the file to
`apps/web/public/design.md`, served at `https://altshelf.app/design.md`, beside `https://altshelf.app/brand.css`, a
standalone stylesheet of the token custom properties in both schemes written by the same sync script. A maintainer
deploying single-source mode, or an agent building an on-brand page anywhere, loads those two URLs. `AGENTS.md`,
`DESIGN.md` and `brand.css` together are what an agent needs to produce something that belongs on AltShelf without
reading the code.

## 9. Notices, sensitive content, settings, reporting

> The redesign, `docs/specs/2026-10-19-redesign-design.md`, amends this section. Where they differ, the redesign wins.

**Notices** (rewritten 2026-09-07; the dialog this paragraph once described was never the App Store's and was retired
with the stack of cards that replaced it). A source's trust and content flags are facts, and the product page shows its
facts in the ribbon under the hero — where `apps.apple.com` now shows age and rating as badges: "Trust" over the trust
word, and "Content" over the flag words joined by `·`, on a source page and on an app page (the flags being the union of
the carrying sources'). Under the ribbon, one quiet line — the info glyph, one sentence in the callout role and the
secondary label saying that nobody has reviewed the publisher and what the labels mean, and a "Got it" control — which
`NoticeGate` shows until it is dismissed, recording every label class the line covered in `localStorage.notices`, so a
reader sees each explanation once. Crawlers see the page content; the line is client-only. Nothing else interrupts.

**Sensitive content.** Apps in a source flagged `nsfw` render icons, screenshots, cards and the hero artwork inside
`Sensitive`, which applies `filter: blur(24px)` with an overlay label and a tap to reveal for that element.
`html[data-nsfw="show"]` disables it globally.

**Settings sheet.** Today's rows plus: Sensitive content (Blur, Show), Notices (list of dismissed classes with Reset),
and About with the version and links. Desktop keeps the sidebar bottom block with the same controls.

**Reporting.** Every source and app page has a Report link opening the `report.yml` issue form with the URL and id
prefilled. `/about` states the policy, the trust levels, the flags, the takedown process and the contact address from
`SECURITY.md`.

## 10. Submissions

The submit form — a dialog on `/sources` opened by `?submit=true`, which `/submit` redirects to (2026-09-07) — is a
react-hook-form of four fields: `url` (HTTPS, required), `handle` (GitHub username, optional), `relationship`
(`developer`, `community`, `found`), `notes` (500 characters, optional). shadcn `Field` components render labels,
descriptions and errors. The rules are said once and read twice (ADR 0016, amended 2026-12-23): the server action parses
every submission with a zod schema, and the browser checks the same rules without zod, which would cost it 16.66 KB. A
test holds the two to one answer.

The server action `submitSource` in `actions/submit-source.ts`:

1. `checkRateLimit('submit')`, five per hour per IP; BotID `checkBotId()`. A limit that cannot be asked is written to
   the log, and the submission goes on to BotID.
2. Normalise the URL; compute the id; reject if the id is in the registry, in `declined.json`, or referenced by an open
   pull request labelled `source` (search by `id:` in the body).
3. Resolve DNS and refuse private and loopback ranges; fetch with a 15 s timeout, at most five redirects, 16 MB cap;
   parse with core; refuse when `FeedError`.
4. Build the registry entry: slug from the feed name (numeric suffix on collision), `trust: unverified`, `flags: []`,
   `origins: ['submission']`, `addedBy` the handle or `anonymous`.
5. Authenticate as the GitHub App (`@octokit/auth-app`, installation on the one repository); create branch
   `source/<slug>`, commit the file, open a pull request labelled `source`, `submission`.
6. The body is generated from a template: name, URL, id, kind, app count, first ten apps as a table, parser warnings,
   the feed's own `nsfw` value as a hint, the submitter's relationship and notes (Markdown-escaped, quoted), and a
   reviewer checklist (trust level, flags, policy, slug).
7. Return the pull request URL; the page shows it with the message that a reviewer checks it.

Secrets: `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`, `GITHUB_APP_INSTALLATION_ID`, `DATABASE_URL`, validated at boot by
`@t3-oss/env-nextjs` in `env.ts`.

## 11. Discovery and health

### 11.1 Crawler

`pnpm discover`, a workspace script in `@altshelf/indexer` (ADR 0039), run by `discover.yml` weekly and on demand:

| Input                         | Method                                                                                                                                                                              |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AltStore Classic trusted list | `https://cdn.altstore.io/file/altstore/altstore/sources.json`                                                                                                                       |
| AltStore PAL trusted list     | `https://cdn.altstore.io/file/altstore/altstore/marketplace-sources.json`; entries without `sourceURL` become `https://<identifier>`                                                |
| PAL recommended collections   | `https://cdn.altstore.io/file/altstore/altstore/recommended-sources.json`                                                                                                           |
| explore.alt.store directory   | Mastodon API `/api/v1/directory?local=true` paged; the `Source URL` profile field                                                                                                   |
| SideStore default list        | `https://sidestore.io/default-sources/`                                                                                                                                             |
| awesome-altstore              | README parsed by its regular line form                                                                                                                                              |
| GitHub topics                 | `altstore-source`, `altstore`, `sidestore`, `altsource`; each repo's README and root scanned for feed URLs                                                                          |
| GitHub code search            | JSON files containing `bundleIdentifier`, `localizedDescription`, `downloadURL`, `iconURL`; kept only when the file parses as a feed with at least one app and is not inside a fork |

Each candidate is normalised and dropped if present in the registry, `declined.json`, or an open pull request. Survivors
are fetched and parsed; those that fail are listed in the pull request body under "could not fetch" rather than added.
One pull request per run, labelled `source`, `discovery`, with one file per source and a table. The same run computes
`origins` for existing entries and includes those diffs.

### 11.2 Blocked lists

The crawler also reads the `blocked` arrays of the AltStore and SideStore lists. A source that appears there gets a pull
request setting `blocked: true` with the reason "blocked upstream".

### 11.3 Health issue

`health.yml` runs `pnpm indexer:health` after every index run, on the snapshot that run published: sources with
`consecutive_failures` covering seven days are listed in one issue titled "Sources failing for 7 days", updated in
place, with the last error, the last successful fetch, and a suggested action (wait, block, remove). Recovery removes
the row from the issue.

## 12. Security

- Fetching: HTTPS only; DNS resolved before connecting and private, loopback, link-local and metadata ranges refused;
  five redirects; 16 MB cap; 15 s timeout; a fixed User-Agent `AltShelf/<version> (+https://altshelf.app)`.
- The GitHub App has `contents: write` and `pull_requests: write` on the one repository and nothing else. The private
  key lives only in Vercel's environment.
- No route starts an index run. `index.yml` does, and its token can write to this repository alone (ADR 0044).
- Visitor text reaches pull request bodies only after Markdown escaping and inside a quote block.
- Content Security Policy from `proxy.ts`: `default-src 'self'`, images from `https:` and `data:`, scripts `'self'` with
  a nonce, no inline event handlers; the twenty-line preference script carries the nonce.
- Dependencies pinned by the lockfile; Renovate opens updates; `pnpm audit` in CI is informational.
- `SECURITY.md` names the reporting address and the takedown path (§9).

## 13. STiX Apps migration and feed hosting

### 13.1 Content

`sources/stix/` holds the content tree exactly as it is in `altsource` today. The CLI's `build` command, ported from
`src/lib/build.mjs`, writes `source.json`, `source.pal.json` and the resolved assets into `apps/web/public/feeds/stix/`.
Turborepo's `build` task for `web` depends on `stix#build`. `baseURL` becomes `https://altshelf.app/feeds/stix/`.

### 13.2 Registry entry

`registry/sources/stix.json` with `url: https://altshelf.app/feeds/stix/source.json`, `trust: community`, flags none.
Because the PAL feed is a separate file, a second entry `stix-pal.json` points at `source.pal.json`; both carry the same
`group: stix` field so the source page shows them as one source with two feeds, and the store switch picks the right
one.

### 13.3 Workflows

`stix-sync.yml`, `stix-links.yml` and `stix-release.yml` are today's workflows with paths updated, committing through
the App identity so production deploys trigger.

### 13.4 Mirror and sunset

`mirror-feeds.yml` runs after each production deploy: it checks out `STiXzoOR/altsource` at its `gh-pages` branch
(created once from the last `dist/`), replaces `source.json`, `source.pal.json` and `assets/`, and pushes with the App
identity. The old URLs keep serving current data indefinitely. The old repository's README gains a banner, its
`source.meta.json` description a sentence, and a final news item "STiX Apps has a new home" links to the new URL. The
repository is archived on GitHub after the mirror has run for 90 days, which does not stop the mirror.

## 14. Brand

> The redesign, `docs/specs/2026-10-19-redesign-design.md`, amends this section. Where they differ, the redesign wins.

AltShelf needs an icon, a wordmark and a header image. This is milestone 7's design pass, run the way M7 was: candidates
generated in code from a brand module in `packages/ui/src/brand/`, rasterised by a script, size-guarded by a test.
Requirements: a mark that reads at 28 px in the sidebar and 180 px as a touch icon; a shelf motif; works on the midnight
hero and on white; a wordmark font chosen and vendored as a subset. STiX Apps keeps its Obsidian icon and Chakra Petch
wordmark as the brand of one source.

## 15. Testing and QA

| Layer                | Tool                                                                       | What                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Parser               | vitest, corpus                                                             | every fixture parses; warnings snapshot; every rule in §4.1 has a unit test                                                                                                                                                                                                                                                                                                                                         |
| Registry             | vitest                                                                     | schema, uniqueness, slug rules, loader                                                                                                                                                                                                                                                                                                                                                                              |
| Database and indexer | vitest on PGlite                                                           | migrations apply; upsert is idempotent; unchanged content hash skips writes; dedupe inside a feed; canonical selection; backoff; tag list returned                                                                                                                                                                                                                                                                  |
| Components           | vitest, Testing Library, jsdom, axe; Storybook addon-vitest and addon-a11y | every storefront and UI component renders in both schemes without axe violations; every story passes; the responsive family renders the right shell per width; the store switch contract                                                                                                                                                                                                                            |
| Conventions          | vitest under `apps/web/__tests__/conventions/` and `lint/__tests__/`       | one scrim constant across dialog, alert, drawer and sheet; token contrast AA in both schemes; the pointer rule scope; no `index.*` file in the tree; the four house lint rules against good and bad fixtures                                                                                                                                                                                                        |
| App                  | Playwright, Chromium and WebKit                                            | 8 widths (320, 360, 375, 430, 768, 1024, 1280, 1920) × 2 schemes: no horizontal overflow on `/`, `/apps`, an app page, a source page, `/sources`, `/news`, `/submit`; sheets open and close; store switch hides and shows rows; blur reveals; notice dismiss persists; search returns and paginates; submit succeeds against a mocked GitHub; single-source mode renders                                            |
| Visual regression    | Playwright `toHaveScreenshot` on the built Storybook and the pages above   | baselines committed under `apps/web/__e2e-tests-snapshots__/`; a change requires an updated baseline in the pull request                                                                                                                                                                                                                                                                                            |
| Storefront review    | Storybook, and Playwright for the layout assertions                        | every component has a story in both schemes with no axe violations; the app matrix below asserts structure — no horizontal overflow, correct reading order, the right content at each breakpoint — at the 8 widths × 2 schemes. There is no pixel comparison against the Astro site: §0's Fidelity row records why, and the App Store's own design language is the target rather than a second implementation of it |
| Performance          | Lighthouse CI, `pnpm size:copies`                                          | §7.10 budgets on every preview                                                                                                                                                                                                                                                                                                                                                                                      |
| Design system        | vitest, `design.md lint`                                                   | the committed `DESIGN.md` frontmatter and `tokens.dtcg.json` equal what `design:sync` generates from `globals.css`; lint passes                                                                                                                                                                                                                                                                                     |
| Security             | vitest                                                                     | the fetcher refuses private ranges, oversize bodies and redirect loops                                                                                                                                                                                                                                                                                                                                              |

The end-to-end job seeds a Postgres service container by running the indexer over the fixture corpus through a fixture
fetcher, so it exercises the real data path without the network.

## 16. Milestones

Each milestone had its own plan document until ADR 0053; `docs/ROADMAP.md` says what is still open. Nothing listed
anywhere in this spec is outside these eight.

| #   | Milestone                   | Delivers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Acceptance                                                                                                                                                                                                                                                                     |
| --- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Foundation                  | Repository, licence, root files, catalog, tooling, house lint plugin, hooks, CI, `tooling/*`, package skeletons with `exports`, `packages/ui` initialised from the preset on Base UI with Hugeicons, Storybook host, `apps/web` empty shell deployed to Vercel with previews, domain attached, Neon provisioned, GitHub App created, AGENTS.md files, `docs/patterns`, CONTRIBUTING.md, a `DESIGN.md` skeleton with the generator and lint wired                                                                                                                                                                                                                                                                                                                                                                | CI green; a preview URL renders a page with one shadcn button in Luma; barrel-ban test passes; a changeset-less change to `core` is rejected                                                                                                                                   |
| 2   | Core and CLI                | `@altshelf/core` per §4 with the fixture corpus; `@altshelf/cli` with today's commands ported to TypeScript                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 100 % of fixtures parse with expected warnings; today's 194 tests' behaviours re-exist as vitest tests                                                                                                                                                                         |
| 3   | Registry, database, indexer | Registry seeded with every source from the research table; Drizzle schema; indexer with cron; `pnpm indexer:run`; `pnpm registry:lint`; registry workflow                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | production database holds all seeded sources; a full index completes within the cron budget; the registry workflow comments on a test pull request                                                                                                                             |
| 4   | Storefront                  | `packages/ui` storefront components on Base UI and Luma with the tokens; responsive dialog family; `/sources/<slug>` and its app, versions and news pages; a story for every component; `DESIGN.md` complete, published with `brand.css`. **A second document, 4b, delivers §19: the App Store layout across the hub and the storefront, publisher colour as a token pair, and the DESIGN.md sections this milestone left to the design pass**. **A third document, 4c, delivers §20: the App Store's own design system as the theme, and every page rebuilt to its App Store counterpart**. **A fifth document, 4e, delivers the redesign (`docs/specs/2026-10-19-redesign-design.md`): the App Store app on phones and tablets, glass, five stores, a category for every app, the PWA, and the brand assets** | every component has a story in both schemes with no axe violations; WebKit and Chromium matrix green; `/sources/stix` carries the same content as today's site; 4b: every page captured at the three sizes in both schemes beside the App Store, and §19.10's assertions green |
| 5   | Hub                         | Home, browse and search, canonical app pages with available-from, sources directory, news, notices, sensitive content, settings additions, about, Open Graph images, public API, sitemap, **localisation per §18: the `[locale]` segment with a hidden default prefix, the `en` catalogue, and formatting through `next-intl`**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Lighthouse budgets green on all four pages; search returns in under 300 ms p95 on production; every page passes axe; a non-default locale renders with its prefix and the default renders without one                                                                          |
| 6   | Submissions and discovery   | Submit form and action, GitHub App flow, crawler, blocked-list sync, health issue                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | a submission from the preview opens a correctly formed pull request; a crawler run proposes only sources absent from the registry                                                                                                                                              |
| 7   | STiX and brand              | Content move, feed build, workflows, mirror, old repo banner and news; the brand assets moved to milestone 4's fifth document                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | old URLs serve current feeds; `altstore://` add of the new URL works on a device; the identity is applied everywhere the STiX brand was and recorded in `DESIGN.md`                                                                                                            |
| 8   | Launch                      | Docs complete, single-source mode and its deploy-your-own README section (§7.9, ADR 0038), `/about`, announcement post as the first hub news item, Speed Insights reviewed for a week                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | no open P1 issues; all workflows green for seven days                                                                                                                                                                                                                          |

The Astro site in `altsource` is retired once milestone 4's screens are complete and reviewed. It remains the reference
for content, layout and behaviour throughout; it is never the reference for pixels.

## 17. Actions only the user can take

These are not deferrals; they are steps in milestone 1 that need the user's accounts.

1. Create the repository `STiXzoOR/altshelf` (public, MIT). The `altshelf` organisation can come later; moving a
   repository keeps redirects.
2. Done on 2026-09-02: `altshelf.app` is bought. Attach it to the Vercel project; optionally `altshelf.dev` and
   `altshelf.store` as redirects.
3. Provision Neon through the Vercel Marketplace on the project.
4. Create the GitHub App (name AltShelf Bot), install it on the repository, and put its id, installation id and private
   key in Vercel's environment.
5. Generate the shadcn preset code at ui.shadcn.com/create with the settings in §8.1 and paste it into the milestone 1
   plan.
6. Ask the AltStore team's agreement to a mark derived from theirs, before launch (redesign §8).
7. Choose where `security@altshelf.app` is delivered. The site, the security policy and the code of conduct give that
   address, and the domain has no mail server, so a message to it bounces (found on 2026-12-23).
8. Decide whether AltShelf sends push notifications. It would have to keep a record of each reader's device, and it
   keeps nothing about readers today.

## 18. Localisation

Added on 2026-09-03. Delivered in milestone 5, which is the first milestone with enough pages for a translation to be
worth writing; the routing and the message plumbing land at its start so nothing has to be retrofitted.

### 18.1 The routing shape

`next-intl` with a **hidden default-locale prefix**: `en-GB` is served at `/apps`, every other locale at `/de/apps`. The
App Router tree moves under `app/[locale]/`, and Next.js 16.3 exposes `params` as a promise the layout awaits, so the
locale is available to every server component without a context provider or a client hook.

- `localePrefix: 'as-needed'` in the routing config. The default locale never appears in a URL, so no existing link
  breaks and nothing needs redirecting.
- `proxy.ts` (the file Next.js 16 renamed middleware to) runs `next-intl`, negotiating from `Accept-Language` and a
  `NEXT_LOCALE` cookie. Since ADR 0048 it runs only for a request it will redirect, because it runs before the edge's
  cache is asked; the rewrites in `next.config.ts` add the locale and the store. Both skip `/api`, `/feeds`,
  `/design.md`, `/brand.css` and static assets. Feeds and the public API are not localised: they are data, and a feed
  that changed shape by locale would be a different feed.
- `setRequestLocale` in each layout so pages stay statically renderable. A page that opts out of static rendering to
  read a locale has given up the thing that makes the catalogue affordable.

### 18.2 Messages

The site speaks `en-GB`, `de`, `el`, `es`, `fr` and `pt-BR` (ADR 0050, 2026-12-24). `LANGUAGES` in
`apps/web/i18n/routing.ts` is the one list of them.

Catalogues live at `apps/web/messages/<locale>.json`, one file per locale, namespaced by route area — `hub`, `source`,
`app`, `submit`, `settings`, `notices`, `about`. `en-GB` is the source of truth. The project writes all six; a
correction by somebody who speaks the language is welcome as a pull request.

A language that is offered is whole. A test fails for a key that is missing or that English does not have, and for a
message that takes other values, tags or counts than the English one. How a language or a text is added is in
`docs/patterns/localisation.md`.

The `en-GB` catalogue is the authority for the copy rules in `DESIGN.md`: sentence case, App Store vocabulary, and
nothing technical on screen. A translation that reintroduces a bundle identifier is a bug in the translation.

### 18.3 Formatting

**One formatting system.** `next-intl`'s `useFormatter` and `getFormatter` wrap `Intl.DateTimeFormat`,
`Intl.NumberFormat`, `Intl.RelativeTimeFormat` and `Intl.ListFormat`, all of which the platform already ships in every
browser and in Node. Day.js is a **parsing** dependency in `@altshelf/core` and its locale files are never loaded:
shipping them would put a second localisation system, and its data, into a bundle that already has one.

| Shown                                  | Formatted with                                                  |
| -------------------------------------- | --------------------------------------------------------------- |
| A release date on a version row        | `format.dateTime(date, 'short')`                                |
| "Updated 3 days ago" on a source card  | `format.relativeTime(date, now)`                                |
| A download size                        | `format.number` with `notation: 'compact'`, from the byte count |
| "Available from Foo, Bar and 3 others" | `format.list`                                                   |

Formats are declared once in `formats` on the request config, so `'short'` means the same thing on every page rather
than being re-specified at each call site.

### 18.4 What is and is not translated

Translated: every string this project writes — navigation, buttons, notices, trust and flag labels, empty and error
states, `/about`, the submit form, settings.

Not translated: anything a source published. An app's name, its description, its version notes and a source's own
subtitle are the publisher's words in the publisher's language, and the feed format has no locale for them beyond the
undocumented `localized` bag the parser already keeps (§4.1). Where that bag holds an entry matching the request locale,
the storefront prefers it; otherwise it shows `base` or `en`, which is what the clients do.

`lang` on `<html>` is the request locale; an element rendering publisher text whose language is known from the
`localized` bag carries its own `lang`, so a screen reader switches voice rather than reading German with an English
one. Where the language is not known it carries `lang=""`, which claims none.

### 18.5 What this changes elsewhere

- **Routing (§7.1):** every page path gains an optional locale segment. A page of our own words is canonical in each
  language, names them all with `hreflang`, and the sitemap has an entry for each. An app, its versions, a source and a
  story are a publisher's words: their canonical is the unprefixed address in every language, the sitemap has that one
  alone, and the links to their other languages are `nofollow` (ADR 0050).
- **Open Graph (§7.7):** images are generated per locale, because a share card with untranslated chrome is worse than an
  untranslated page, and `og:url` is the page's own address in its language. One whose letters no font of the renderer
  has is the English one.
- **Testing (§15):** the unit tests hold every language to the list and the catalogues. The Playwright matrix has one
  non-default locale throughout, and the others where they differ: who is sent where, letters, and the longest words.
- **Milestone 5** delivers it, alongside the hub pages that first need it. Milestone 4's storefront components take
  their strings as props and are locale-agnostic, so nothing there has to change when this lands.

## 19. The App Store layout

> The redesign, `docs/specs/2026-10-19-redesign-design.md`, amends this section. Where they differ, the redesign wins.

Added on 2026-09-04, after milestone 6, at the user's direction: the hub and every storefront page are rebuilt to the
App Store's own anatomy, at phone, tablet and desktop sizes, so that a visitor's first reaction is "this was built by
the people who build the App Store". §0's Fidelity row still holds — the values are Tailwind's and shadcn's, nothing is
traced — but the _reference_ moves from the Astro site to `apps.apple.com` itself, measured on 2026-09-04 at 390, 834
and 1440 px in both schemes: the product page, Top Charts, a developer page, a Today story and the front. Milestone 4b
delivers this section (§16 row 4, second document). ADR 0041 records the decision; ADR 0040 the return of publisher
colour that it depends on.

### 19.1 Three interfaces, unchanged

`docs/patterns/storefront-review.md`'s line stands: a phone below 640 px, a tablet from 640 to 1023 px with the phone's
anatomy in a wider column, and the `apps.apple.com` lockup with a sidebar from 1024 px. `apps.apple.com` keeps its
sidebar down to about 735 px; AltShelf does not, because a tablet is an iPad and the iPad App Store is a tab bar. The
end-to-end matrix in `layout.spec.ts` asserts it and is not changed. **Amended by §20.1 on 2026-09-05: the sidebar
appears from `sm` (484 px), as it does on `apps.apple.com`, and the matrix moves with it.**

### 19.2 Type

Roles, not sizes. A component names the role and the table says what it is at each interface. Every value is a Tailwind
step; the App Store's measured pixel is beside it so a reviewer can see how far the step is from it.

| Role                  | Phone                                                                 | Tablet                  | Desktop                                   | App Store measured       |
| --------------------- | --------------------------------------------------------------------- | ----------------------- | ----------------------------------------- | ------------------------ |
| Large title (page)    | `text-4xl font-bold tracking-tight`                                   | same                    | `text-2xl font-bold tracking-tight`       | iOS 34; web 26           |
| Hero title            | `text-xl font-bold`                                                   | `text-2xl font-bold`    | `text-4xl font-bold tracking-tight`       | web 17, 22, 34           |
| Hero subtitle         | `text-sm font-medium`                                                 | `text-base font-medium` | `text-lg font-semibold`                   | web 13, 15, 17 at 60 %   |
| Hero meta line        | `text-xs`                                                             | `text-sm`               | `text-sm`                                 | web 13                   |
| Section title         | `text-2xl font-bold`                                                  | same                    | `text-lg leading-6 font-bold`             | iOS 22; web 17/22        |
| Section link          | `text-base font-semibold text-primary`                                | same                    | chevron after the title, no separate link | iOS 17; web 17 + chevron |
| Feature card title    | `text-2xl font-bold text-balance`                                     | `text-3xl`              | `text-3xl font-bold text-balance`         | 28                       |
| Feature card eyebrow  | `text-xs font-semibold uppercase tracking-wide`                       | same                    | same                                      | 11                       |
| Row name              | `text-base font-semibold`                                             | same                    | same                                      | iOS 17; web 15           |
| Row subtitle          | `text-sm text-muted-foreground`                                       | same                    | `text-xs text-muted-foreground`           | iOS 13; web 12           |
| Chart card name       | `text-sm font-semibold text-center`                                   | same                    | same                                      | 13                       |
| Ribbon label          | `text-xs font-semibold uppercase tracking-wide text-muted-foreground` | same                    | same                                      | 11                       |
| Ribbon value          | `text-xl font-semibold tabular-nums`                                  | same                    | same                                      | 22                       |
| Ribbon sub            | `text-xs text-muted-foreground`                                       | same                    | same                                      | 12                       |
| Body (publisher text) | `text-base`                                                           | same                    | `text-sm leading-relaxed`                 | iOS 17; web 13/18        |
| Information label     | `text-sm text-muted-foreground`                                       | same                    | same                                      | 13                       |
| Information value     | `text-sm`                                                             | same                    | same                                      | 13                       |
| Footnote              | `text-xs text-muted-foreground`                                       | same                    | same                                      | 12                       |

Dynamic Type is §8.3's one declaration and needs nothing here. Headings keep `text-wrap: balance`, paragraphs `pretty`,
every number a reader compares is `tabular-nums`.

### 19.3 Geometry

| Measure                | Phone                                              | Tablet                 | Desktop                                           | App Store measured             |
| ---------------------- | -------------------------------------------------- | ---------------------- | ------------------------------------------------- | ------------------------------ |
| Gutter                 | `px-4`                                             | `px-6`                 | `px-10`                                           | 16 / 25 / 40                   |
| Content width          | fluid                                              | fluid                  | `max-w-7xl`                                       | fluid to 1180 at 1440          |
| Sidebar                | —                                                  | —                      | `w-64`, `px-6`                                    | 260, 25                        |
| Sidebar row            | —                                                  | —                      | `h-8 rounded-md text-sm`                          | 207 × 30, radius 6, 15 type    |
| Vertical rhythm        | sections `gap-8`                                   | `gap-8`                | `gap-10`                                          | 32 / 40                        |
| Hero height            | content                                            | `min-h-52`             | `min-h-72`, words centred in the band             | 200 / 286                      |
| Hero icon (app)        | `size-32 rounded-icon`                             | `size-32 rounded-icon` | `size-48 rounded-icon`                            | 128 / 128 / 194 at 22 %        |
| Hero icon (source)     | `size-24 rounded-full`                             | `size-32 rounded-full` | `size-48 rounded-full`                            | AltStore source icon is round  |
| Hero padding           | `px-4 pt-14 pb-6`                                  | `p-6`                  | `px-10 py-10`                                     | web 25 / 40                    |
| Row icon               | `size-16 rounded-icon`                             | same                   | same                                              | iOS 64; web 64                 |
| Row on phone           | flat, an inset hairline under the words            | same                   | no ground, no line, `gap-4`                       | iOS list row; web lockup       |
| Lockup grid            | one column, `gap-2`                                | `grid-cols-2 gap-x-6`  | `grid-cols-3 gap-x-10 gap-y-6`, `2xl:grid-cols-4` | 353 wide, 40 × 24 gaps         |
| Shelf                  | `shelf-gap-4`, bleeds to the edge                  | `shelf-gap-6`          | `shelf-gap-6`, clipped at the column              | whole cards, never a cut one   |
| Lockup columns (shelf) | `shelf-cols-11/10`, three rows                     | `shelf-cols-2`         | `shelf-cols-3`, `2xl:shelf-cols-4`                | App Store "Top Free" columns   |
| Feature card           | `shelf-cols-1`, `aspect-3/4`                       | `shelf-cols-2`         | `shelf-cols-3`, `aspect-3/4`, `rounded-2xl`       | 393 × 526, radius 17           |
| Feature card lockup    | icon `size-10`, `text-sm` / `text-xs`              | same                   | same                                              | 40 icon, 15 / 12 type          |
| Hero card (home)       | `shelf-cols-1`, `aspect-3/4`, dots                 | same                   | `aspect-13/6`, `rounded-2xl`, dots, `text-4xl`    | 1054 × 488, radius 17, 34 type |
| Chart card grid        | `grid-cols-2 gap-3`                                | `grid-cols-3 gap-4`    | `grid-cols-4 gap-6`, `xl:grid-cols-5`             | 5 across at 1440, 200 wide     |
| Chart card shelf       | `shelf-cols-11/5`                                  | `shelf-cols-3`         | `shelf-cols-4`, `xl:shelf-cols-5`                 | 5 across at 1440               |
| Category tile          | `grid-cols-2 gap-3`, `aspect-video`                | `grid-cols-3`          | `grid-cols-4 gap-4`, `xl:grid-cols-5`             | the Categories grid            |
| Chart card             | `Card` `p-4 gap-2`, icon `size-14`, rank `text-sm` | same                   | same                                              | 192 square, 57 icon, 24 pad    |
| Screenshot             | `h-78 w-auto rounded-xl`                           | same                   | `h-136 w-auto rounded-2xl`                        | one height, 539 at 1440        |
| Screenshot gap         | `gap-3`                                            | `gap-3`                | `gap-5`                                           | 12 / 20                        |
| Ribbon                 | snap strip, item `min-w-24`                        | snap strip             | spread, `justify-between`                         | scrolls below 1024             |
| Information            | inset list, `bg-card rounded-2xl px-4`             | same                   | `grid-cols-2 gap-x-5 gap-y-6`, `lg:grid-cols-3`   | 1 col / 3 cols at 24 × 20      |
| News card              | `shelf-cols-1`, `aspect-4/5`, 3:2 art              | `grid-cols-2`          | `grid-cols-3`                                     | Astro 340 wide; App Story card |
| Nav bar                | `h-11`, material on collapse                       | same                   | —                                                 | 44                             |
| Tab bar                | `h-14`, floating, `inset-x-3 bottom-3`             | same                   | —                                                 | 49 + safe area                 |

The desktop hero is full-bleed across the content column — no gutter — with its content inset by the gutter, as
`apps.apple.com` does. On a phone it runs under the transparent nav bar and the icon, title and Get pill sit in the
tinted ground the way AltStore's own app header does.

### 19.4 Elevation and motion

Elevation is a reason, not a decoration (DESIGN.md). Chart cards and feature cards carry `shadow-sm` in light and rise
by `--card` alone in dark, where `shadow-*` is `dark:shadow-none`. A feature card lifts to `shadow-md` on hover. Heroes,
rows, ribbons and information carry no shadow. Bars and sheets keep the material `bg-background/80` with
`backdrop-blur-xl`, opaque under reduced transparency.

Motion is `transition-[color,background-color,opacity,transform,box-shadow] duration-200 ease-out` on anything that
responds to a pointer. Press is `active:opacity-70` on rows and cards; buttons keep Luma's `active:translate-y-px`. Art
in a feature card darkens by `brightness-95` on hover, as the App Store's does. Shelves scroll `scroll-smooth`, the
chevron on a section title moves `translate-x-px` on hover. `motion-reduce:transition-none` on every one of them, and
the tab bar never hides. Its selection moves from tab to tab, except under reduced motion, and no icon does (§20.7).

### 19.5 Publisher colour, and the icon mask

ADR 0036 removed `--tint` and `--on-tint`, and its consequences paragraph named the row that lost the publisher's colour
as the strongest reason someone might want the decision back. On 2026-09-04 the user took it back (ADR 0040): a
storefront that is every publisher's colour on the hero and one product everywhere else is what the App Store is.

**The pair.** `globals.css` declares `--tint` and `--tint-foreground` in `:root` and `.dark`, both defaulting to the key
colour pair, mapped in `@theme inline` as `--color-tint` and `--color-tint-foreground` so `bg-tint` and
`text-tint-foreground` are ordinary utilities. A page that knows a publisher's colour sets both on the element that
paints it, as an inline `style`, from `apps/web/lib/tint.ts`: `tintPair(tint)` takes the canonical oklch string the
parser stored and returns the ground and a foreground that reaches AA on it. The foreground is white, as the App Store's
hero text is; where white does not reach 4.5:1 the tint is moved along L, towards black, until it does. The hue is the
publisher's, and so is as much of the chroma as sRGB holds at that lightness (`fitToSrgb`, amended 2026-12-24). Either
white or black reaches AA on any colour, so a rule that tried black second would never darken anything and a pale tint
would get a dark-text hero. The colour maths is `@altshelf/core/colors`'s.

**Never dimmed.** Text on the tint is solid `text-tint-foreground`, never an opacity or an alpha: the pair guarantees AA
for solid white only, and browsers composite in gamma space, so white at 80 % over a ground that just passes lands near
3:1. The App Store's quieter lines are quieter here by size and weight.

**Where it paints.** The hero ground of a source page and of an app page; the ground of a feature card whose app has no
screenshot; the ground of a news card, from the item's own tint. Nowhere else: rows, chips, pills and text stay on the
theme, and the Get pill is the key colour on every page. The two tokens are in `token-contrast.test.ts` as a pair that
must reach AA at their defaults, in `token-oklch.test.ts` with their sRGB values, and in `stylesheet.test.ts` as the
named exception to "the vocabulary is shadcn's".

**The icon mask.** `@theme` gains `--radius-icon: 22.37%`, the ratio of iOS's icon mask, so `rounded-icon` is the corner
of every app icon at every size. §8.5's Shapes row already named the 23 % radius; this is the token behind it, and it is
a ratio rather than a length, which is why the derived-from-`--radius` guard exempts a percentage.

### 19.6 Components

Every component lives in `apps/web/components/storefront/` (ADR 0037), takes its strings as props (§18), carries
`data-slot` on every part, and has a story at the three sizes in both schemes. New:

| Component        | Anatomy                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hero`           | The product hero. A `bg-tint text-tint-foreground` ground carrying the artwork — a source's header image, or an app's first screenshot, else its icon — as `next/image` blurred and saturated under a shade `from-transparent to-black/60`, and over it the icon tile, the title (an `h1`), the subtitle, a meta line, the actions row and, on a source, the ribbon. Artwork from a flagged source sits in `Sensitive`. |
| `lockup-columns` | The App Store's "Top Free" shelf: `shelf` whose children are columns of three `app-row`s, snapping per column, with an optional rank on each row.                                                                                                                                                                                                                                                                       |
| `chart-card`     | The Top Charts card: `Card` with a rank in the corner, a centred icon, the name, one line under it and a View pill that is a `span`, because the card is the link.                                                                                                                                                                                                                                                      |
| `info-grid`      | The Information section's `dl`: inset grouped rows on a phone, a two- or three-column grid from `lg`, each entry a term and a value, values `tabular-nums` where they are numbers.                                                                                                                                                                                                                                      |
| `whats-new`      | The latest version's notes clamped at three lines with a control, the version and its date in a column on the right from `lg`, and the Version history link as the section's chevron.                                                                                                                                                                                                                                   |
| `page-title`     | Every hub page's large title: the `h1`, an optional lede, an optional trailing control (a search field, a filter), and the sentinel `HubChrome` watches so the nav bar takes the title over on a phone.                                                                                                                                                                                                                 |
| `share-button`   | `Button` `outline` with the share icon; `navigator.share` where it exists, else the clipboard with a live-region "Link copied". Hidden label below `lg`.                                                                                                                                                                                                                                                                |
| `pagination`     | Previous, next and the page count for the directory, as links so a crawler follows them.                                                                                                                                                                                                                                                                                                                                |

Reworked, keeping their names and their tests where the behaviour is unchanged:

| Component        | Change                                                                                                                                                                                                                                                                                                                                                                 |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app-row`        | The small lockup: `rounded-icon` icon, the §19.2 row type, a `Beta` badge when the listing is a beta, an optional rank, the View pill in `pill` variant and `sm` size — the key colour as words on a tenth of itself, as every App Store pill; below `lg` a flat row with an inset hairline as the iOS store lists, from `lg` the bare lockup. `AppView` gains `beta`. |
| `feature-card`   | The Today card: `aspect-3/4`, `rounded-2xl`, the eyebrow as a tab in the card's tint at the top-left corner, the title at §19.2's size, the bottom lockup on `bg-black/15 backdrop-blur-xl`, `bg-tint` when there is no screenshot, art darkens on hover, `shadow-sm` to `shadow-md`.                                                                                  |
| `source-card`    | Becomes the chart-card shape for sources: round icon, name, "N apps", the trust badge, the health dot; the row shape survives as `available-from`'s rows.                                                                                                                                                                                                              |
| `news-card`      | `bg-tint text-tint-foreground` from the item's tint, image `aspect-3/2` above, the date as the eyebrow, and an optional `app-row` beneath the card when the item names an app.                                                                                                                                                                                         |
| `section-header` | On a phone the title with See all on the right; from `lg` the title is the link and a chevron follows it, as `apps.apple.com` does. An optional lede under the title.                                                                                                                                                                                                  |
| `ribbon`         | Takes the §19.2 roles, `min-w-24` items, an optional `sub` line already supported; on a source it carries apps, PAL, sideload, news and updated.                                                                                                                                                                                                                       |
| `screenshots`    | The §19.3 sizes and radii; a device row under the strip naming iPhone and iPad as the App Store does; the lightbox unchanged.                                                                                                                                                                                                                                          |
| `sidebar`        | The hub's gains a search form (`InputGroup`, a GET form to `/apps`) under the lockup and a Categories group of the eight categories with icons, each a link into browse; the storefront's gains the search form to that source's apps. Both keep the store switch and the appearance control.                                                                          |
| `nav-bar`        | Unchanged, and now rendered by `HubChrome` as well, taking the page title over from `page-title`'s sentinel.                                                                                                                                                                                                                                                           |
| `empty-state`    | Unchanged in shape; every list on every page gets its own words.                                                                                                                                                                                                                                                                                                       |

`available-from` keeps its rows and gains the source's icon at `size-10`, the version, the health and a Get pill that is
that carrier's install sheet. `text` keeps its clamp. `permissions` keeps its App Privacy cards.

### 19.7 Pages

The section order on each page. A section with nothing in it is omitted, except where a designed empty state is named.

**`/` Home.** `page-title` "AltShelf" with the tagline. Featured: a shelf of `feature-card` from `featured`. New and
updated: `lockup-columns` from `recent`. Carried by the most sources: `lockup-columns` from `popular`, ranked. Top
sources: a shelf of `chart-card` from `topSources`. One `lockup-columns` per category shelf the catalogue answers, the
three largest categories, each titled in the category's words and linking to browse filtered by it. Latest news: a shelf
of `news-card` from `news(6)`. Browse by category: the chips. Numbers: a `ribbon` of sources, apps and "Updated _n_ ago"
from `stats`. Empty catalogue: one `empty-state` in place of everything below the title.

**`/apps` Browse.** `page-title` "Apps" with the search field as its trailing control from `lg` and under it below. The
category chips — links into the category pages, as `apps.apple.com`'s are into its grouping pages, over the front only
and never over a search (2026-09-06). The result count as a live region. Results as a lockup grid, newest first when the
query is empty, relevance when it is not, infinite scroll as today. Empty query never shows an empty state; a query that
matches nothing shows "Nothing matched" with the chips as the way out.

**`/apps/[bundleId]`.** `hero` from the canonical listing: subtitle, meta "Free · _clients_ · _n_ sources", Get opening
the install sheet for the recommended source, Share. `ribbon`: version, size, requires, updated, developer, category.
`screenshots`. `text` description with `lang`. `whats-new` with the canonical source's latest notes. Available from.
Privacy and permissions. Information: developer, size, category, compatibility, version and date, available on,
recommended source, first indexed. More from _source_: a lockup grid of six other apps from the recommended source.
Report link.

**`/apps/[bundleId]/versions` and the source's.** `page-title` "Version history" with the app's row as the lede, then
the versions as grouped rows: version and date on one line, kind, size and requirement on the next as a footnote, the
notes clamped at three lines. Empty: "No version history".

**`/categories/[category]` — the grouping page (2026-09-06).** `apps.apple.com/…/grouping/<id>`, read from its DOM at
three widths: the category's name as the title in the 54 px box; the category's featured apps — those with a screenshot
— as the hero carousel 13 under it (the card at 67 at 1440, 524 × 699 at 285 on a tablet, 390 × 520 at 44 on a phone)
under the ambient background; then the shelves, each with a title and See all, the first title 45 under the card — "New
and updated" in the category, "Carried by the most sources" in it, and the sources that carry the most of it as chart
cards — with See all leading to the results list narrowed to the category. On a phone the title is overlaid on the hero,
as `with-overlaid-title` places it: absolute at 25 / 12 in white .92 with `plus-lighter` over the card's top-left; a
category with nothing to feature keeps the ordinary title box. The sidebar lights the category's row and nothing else. A
category the catalogue documents but holds nothing of is not found.

**`/sources` Directory.** `page-title` "Sources" with the lede and the Submit link. A `segmented` trust filter bound to
`?trust=`, All first. The count. A `chart-card` grid ranked by apps carried, healthy sources first, unreachable last.
`pagination` over the 24-per-page directory. Empty: "No sources yet".

**`/sources/[slug]`.** `hero` with the header image or the icon, the round icon tile, the name, the subtitle, the trust
badge and health dot as the meta line, Add to AltStore opening the install sheet, Share, and the ribbon: apps, PAL,
sideload, news, updated. Below the hero on a phone, the store switch. The feed chip. Notices. Featured: `feature-card`
shelf from the source's `featuredApps` in the publisher's order, else the first six listings with screenshots. News: a
`news-card` shelf from the source's news. Apps: a lockup grid of the first twelve, See all to the list. About: the
description and the website link, in a two-column grid from `lg`. Report link. Empty source: the hero and one
`empty-state`, "No apps yet" with "Add this source anyway".

**`/sources/[slug]/apps`.** `page-title` "Apps" with a search field that filters the list by name, subtitle and
developer through `?q=` (nuqs, no request). The lockup grid of the listings sixty at a time through `?page=`, as the
directory pages, with the search reading every row and a new query starting from its first page; the store switch hiding
rows in CSS as today. Empty query and no apps: "No apps yet"; a query matching nothing: "Nothing matched".

**`/sources/[slug]/apps/[bundleId]`.** As the canonical page, with Get installing from this source, no Available from,
and More from _source_ from this source's other listings.

**`/news` and `/sources/[slug]/news`.** `page-title` "News" with the lede. A `news-card` grid, each with its `app-row`
beneath when the item names an app, and on the hub the source's name as a byline under the card. Empty: as today.

**`/about` and `/submit`.** `page-title` only; the content is milestone 5's and 6's.

### 19.8 Data

Five reads join `HubRepository`, all `'use cache'` under `catalog` with `cacheLife('hours')`:

- `shelves()` grows: `Shelf` becomes a discriminated union — `featured`, `recent`, `popular`, or `category` with its id
  — and the read returns the featured shelf, the two existing ones and one per category among the three largest.
  Featured is the catalogue's apps whose canonical listing has at least one screenshot, ordered by trust rank then
  latest date; twelve of them.
- `topSources(limit)`: unblocked sources with apps, ordered by app count, trust rank and name, healthy first; the home
  asks for twelve.
- `stats()`: how many sources are listed, how many apps the catalogue holds, when a run last read any feed, and the
  instant the numbers were counted — "Updated _n_ ago" is read against that instant rather than the clock, because a
  prerender may not read the clock and a cached instant is a stable one.
- `search()` accepts an empty query. `catalog.searchPage` gains `match: 'all'`, which drops the text condition and
  orders by `sort`, defaulting to `recent` for an empty query. The route handler and the browse island change nothing.
- `CarrierView` gains `feedUrl`, so the canonical page's Get can build that carrier's install links.

`AppView` gains `beta`, read from `apps.beta` and, on the catalogue row, false. `NewsItem` gains `tint`. The fixture
corpus in `@altshelf/constants/test-support` gains a beta listing, a screenshot-less listing and a tinted news item so
every state has a story.

### 19.9 States

Every list on every page has a designed empty state with its own words, a loading state that holds the layout — hero,
ribbon, shelf and grid skeletons matching §19.3's geometry — and an error boundary that says what failed and offers the
way back. Sensitive artwork is blurred in the hero, the feature card and the news card as it is in the row. A listing
that is a beta says so on its row and in its hero meta line. A source with no icon shows its initial in a round tile; an
app with no icon shows its initial in a `rounded-icon` tile; a hero with no artwork at all is the tint alone. An offline
source's hero still renders, with the health dot saying so.

### 19.10 The review contract

§15's storefront-review row gains: `storefront.spec.ts` asserts on the app page the hero, the ribbon and the section
headings in §19.7's order; on the home page the featured shelf and at least three shelves; on `/apps` that rows are
listed with no query; on `/sources` that the filter and the pagination work. The pass that closes the milestone captures
every page at 390, 834 and 1440 px in both schemes beside the App Store captures from 2026-09-04 and records what
differs and why in the plan.

## 20. The App Store, faithfully

> The redesign, `docs/specs/2026-10-19-redesign-design.md`, amends this section. Where they differ, the redesign wins.

Added on 2026-09-05, at the user's direction, after milestone 4b's third review pass: "I want to see the altshelf become
the app store for altstore sources and apps to every pixel." §19 mapped the App Store's measurements onto Tailwind's
steps; the user's verdict was that a mapping is not a clone. This section records what `apps.apple.com` _is_ — read on
2026-09-05 from its stylesheet (one file, 2,151 rules, 1,323 custom properties) and from a computed-style dump of every
element on its Today, Apps, Games, Categories, category, Top Charts, room, product, developer, story and search pages at
390, 834 and 1440 px in both schemes — and makes those values AltShelf's design system. Milestone 4c delivers it (§16
row 4, third document). ADR 0042 records the decision. Where this section is silent, §19 stands.

The principle: **the palette is AltStore's; everything else is the App Store's.** The key colour stays ADR 0031's teal
and its dark mint, publisher colour keeps ADR 0040's pair, and every other value — breakpoint, ground, alpha, radius,
shadow, type role, gap, material, duration — is `apps.apple.com`'s own, declared once as a Tailwind theme token or a
role utility in `globals.css` and named from a component by its Tailwind name.

### 20.1 Breakpoints

`apps.apple.com` breaks at 484, 740, 1000, 1260, 1580 and 1940 px. Tailwind's named steps take those values in `@theme`,
so a class keeps its Tailwind name and breaks where Apple's layout does:

| Step  | Value | What changes there on `apps.apple.com`                                                                   |
| ----- | ----- | -------------------------------------------------------------------------------------------------------- |
| `sm`  | 484   | The sidebar appears; the phone's 44 px bar goes; nav rows become 32 px with 24 px icons; search is 12 px |
| `md`  | 740   | The footer's two slots sit side by side                                                                  |
| `lg`  | 1000  | Shelves clip to the column and get paddles and the mask fade; the large title becomes 26 px; gutters 40  |
| `xl`  | 1260  | Today cards lay out in rows, the first stretched; the dots pill appears; buttons shrink to 28 px         |
| `2xl` | 1580  | One more column in every shelf                                                                           |
| `3xl` | 1940  | One more again                                                                                           |

At every width AltShelf is `apps.apple.com`. Below `sm` that is the website's own phone chrome — a 44 px bar with a
hamburger and the wordmark, the sidebar as a drawer behind it, no tab bar — and one type scale: the website sets its
`h1` at 26 px on a phone as on a desktop. Milestone 4c's first cut gave the phone the iPhone App Store's nav bar, large
title and tab bar instead; Task 31 of its plan measured the website at 390 and replaced them. This amends §19.1: the
sidebar is present at 834 px, as it is on `apps.apple.com` at that width.

### 20.2 Grounds, labels and lines

Measured from `:root` and its `prefers-color-scheme: dark` block, stored in oklch (ADR 0033), mapped onto shadcn's names
so every primitive picks them up unchanged.

| Token                          | Light                | Dark                    | App Store variable                                   |
| ------------------------------ | -------------------- | ----------------------- | ---------------------------------------------------- |
| `--background`                 | `#f5f5f7`            | `#151515`               | `--pageBg`                                           |
| `--foreground`                 | black at 0.88        | white at 0.92           | `--systemPrimary`                                    |
| `--muted-foreground`           | black at 0.56        | white at 0.64           | `--systemSecondary`                                  |
| tertiary label (via `/48`)     | black at 0.48        | white at 0.40           | `--systemTertiary`                                   |
| `--card`                       | `#ffffff`            | white at 0.10           | the chart card, the search card                      |
| `--bar`                        | `#ffffff`            | `rgb(46,46,46)`         | the phone bar, the drawer (2026-09-07)               |
| `--chip`                       | `#ffffff`            | `#363638`               | the category chip, opaque over the wash (2026-09-07) |
| `--muted`                      | black at 0.05        | white at 0.05           | `--shelfBG`, `--systemQuinary`                       |
| `--secondary`                  | black at 0.10        | white at 0.10           | `--systemQuaternary`                                 |
| `--border`                     | black at 0.15        | white at 0.10           | `--labelDivider`                                     |
| `--input`                      | black at 0.15        | white at 0.15           | `--searchBarBorderColor`                             |
| `--sidebar`                    | `rgba(60,60,67,.03)` | `rgba(235,235,245,.03)` | `--navSidebarBG`                                     |
| `--sidebar-accent`             | `rgba(31,31,31,.07)` | white at 0.08           | `--navSidebarSelectedState`                          |
| `--sidebar-border`             | black at 0.15        | white at 0.10           | `--labelDivider`                                     |
| `--popover`                    | `#ffffff`            | `#2b2b2b`               | menus and sheets                                     |
| `--footer`                     | `#f2f2f2`            | `#323232`               | `--footerBg`                                         |
| `--primary`                    | ADR 0031's teal      | ADR 0031's mint         | `--keyColor` — the one AltStore value                |
| `--tint` / `--tint-foreground` | ADR 0040             | ADR 0040                | `--today-card-accent-color`                          |

Text on artwork is white at 0.92 with its secondary at 0.56, composited `plus-lighter`; on a pale tint the card switches
to `on-light` and uses the light-scheme labels. The `lg` media block that gave the desktop a different ground from the
phone is gone: the App Store's page ground is one value per scheme at every width.

### 20.3 Radii, shadows, strokes

| Token          | Value                        | App Store                                                                                                                                |
| -------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `rounded-xs`   | 4 px                         | the search field                                                                                                                         |
| `rounded-sm`   | 6 px                         | the sidebar row, the shelf paddle                                                                                                        |
| `rounded-md`   | 9 px                         | `--global-border-radius-small`; a chip                                                                                                   |
| `rounded-lg`   | 12 px                        | `--global-border-radius-medium`; a category tile                                                                                         |
| `rounded-xl`   | 17 px                        | `--global-border-radius-large`; every card, the hero, the strip                                                                          |
| `rounded-2xl`  | 24 px                        | `--global-border-radius-xlarge`; the chart card, a sheet's top                                                                           |
| `rounded-3xl`  | 28 px                        | the search card (2026-09-07)                                                                                                             |
| `rounded-4xl`  | 32 px                        | Tailwind's own: Luma's pill base, the dialog, the card, the input group — infinite, it drew the submit dialog as an ellipse (2026-09-07) |
| `rounded-full` | 1000 px                      | the pill, the dots, the segmented control                                                                                                |
| `rounded-icon` | 23 %                         | `.app-icon.rounded-rect`; 25 % when Apple pre-renders                                                                                    |
| `shadow-sm`    | `0 3px 9px rgba(0,0,0,.08)`  | `--shadow-small`; cards, lockup artwork                                                                                                  |
| `shadow-md`    | `0 3px 20px rgba(0,0,0,.08)` | `--shadow-medium`; the hero                                                                                                              |

The radii are no longer derived from one `--radius`; the seven are declared, and `4xl` is the pill so a registry
component keeps its shape — which is why the drawer's popup names `rounded-t-2xl` itself (2026-09-07: on the theme's
`4xl` a phone sheet's corners were half its height). Artwork carries a 0.5 px inset stroke of `--foreground` at 0.10
(0.25 in dark) so a white icon has an edge on a white card — an `@utility artwork-stroke`. Shadows are the same in both
schemes; the App Store does not switch them off in dark.

### 20.4 Type roles

Eleven roles as `@utility text-<role>`, each the App Store's size and line height at every width — the website uses one
scale at 390 as at 1440. Weight is `font-*`; the App Store's `-emphasized` is 700 for titles and 600 for the rest, and
is named where used.

| Role          | Size / line | Where                                                                 |
| ------------- | ----------- | --------------------------------------------------------------------- |
| `header`      | 34 / 40     | the Today card's title; the hero's title from `lg`; the product name  |
| `large-title` | 26 / 32     | the page title                                                        |
| `title-1`     | 22 / 26     | the ribbon's figures; the hero's title below `lg`; a version's number |
| `title-2`     | 17 / 22     | section titles; category tile names; the hero's subtitle              |
| `title-3`     | 15 / 20     | lockup names; sidebar rows; the hero pill's words (700)               |
| `headline`    | 13 / 16     | chart-card names; the pill's words (700); chips                       |
| `body`        | 13 / 16     | ledes, descriptions, information                                      |
| `callout`     | 12 / 15     | lockup subtitles; eyebrows (600); footer                              |
| `subhead`     | 11 / 14     | ribbon labels; the small pill                                         |
| `footnote`    | 10 / 13     | sidebar group labels; footnotes                                       |
| `caption`     | 10 / 13     | the dots' labels; the smallest meta                                   |

Every heading keeps `text-wrap: balance`, every paragraph `pretty`, every compared number `tabular-nums`.

### 20.5 The chrome

**Sidebar** (`.navigation`, from `sm`). 260 px, `bg-sidebar`, a 1 px `border-sidebar-border` on its inline end, full
height, sticky. Its header is the lockup "AltShelf for _store_" with a chevron — `apps.apple.com`'s platform switcher,
"App Store for iPhone ⌄", which drops a menu of platforms; AltShelf's drops the store filter (All, AltStore PAL,
AltStore Classic, SideStore) and the sidebar's Store group is gone. Under it the search field: 32 px, white,
`border-input`, `rounded-xs`, a 12 px glass at 10 px inset, the placeholder `text-callout` at 54 %. The header is 54 px
tall. Rows are 32 px, `rounded-sm`, 4 px padding, 2 px apart, an icon box of 24 with a 20 px glyph in the key colour,
the label `text-title-3`; the selected row sits on `bg-sidebar-accent` at `font-medium` and nothing else changes — no
colour, no icon swap. A group label is `text-footnote` semibold secondary with 12 px above the first row. The foot holds
the appearance control in the App Store's segmented control: ground `rgba(118,118,128,.12)`, the selected segment white
with `0 3px 8px rgba(0,0,0,.12), 0 3px 1px rgba(0,0,0,.04)` and a hairline, `rounded-full`.

**Phone chrome** (below `sm`; the bar and the drawer re-measured live on 2026-09-07). `apps.apple.com`'s: a sticky 44 px
bar under `shadow-xs` (0 1px 2px at .1), a three-column grid 12 px from the start and 11 from the end — the hamburger, a
44 × 44 button holding two 20 × 2 bars in the key colour 6 px apart; the wordmark centred as the way home. The App
Store's web bar is opaque on `--bar` — white, and `rgb(46,46,46)` dark — with no blur; AltShelf's is that colour at 80 %
over `saturate(1.8) blur(20px)`, the iOS App Store's material, by the user's choice of 2026-09-07 and the one recorded
divergence from the web. The drawer is the App Store's: the whole navigation sliding in under the bar, full width and to
the viewport's foot on `--bar`, with no scrim, while the hamburger's two bars turn into the X that closes it; a dialog
that also closes on Escape and any navigation. No tab bar, no nav bar and no settings sheet: the store menu, the search
and the appearance control are the sidebar's on every width, and a page carries no segmented control of its own for the
store.

**Footer.** `bg-footer`, `text-callout` secondary; the locale row first with each entry separated by a 1 px
`border-secondary` at 10 px either side; then the copyright line; then the links row. Above `md` the two slots sit side
by side.

**Gutters.** 24 px below `lg` (the App Store's `--bodyGutter` is 25), 40 px from `lg`; the phone's 20. Content is fluid:
at 1440 the column is 1180 and the content 1100.

### 20.6 The furniture

**Page title** (`.header-container`). `text-large-title` bold at every width in a 54 px box — 11 px above and below —
directly under the phone's bar or at the column's top, with the lede `text-body` secondary beneath. Its gutter is 25 px
to `lg` and 40 from it (`PAGE_TITLE_INSET`). On the Today page the first row sits 8 px under the box on a phone and 16
from `lg`; on Apps the chips sit 3 and 12.

**Section header** (`.title-action-wrapper`). `text-title-2` bold, and when the section links onward a 12 px chevron in
`--foreground/48`, 6 px after the words, that moves 1 px along the inline axis in 210 ms ease-out under the pointer. The
lede `text-body` secondary 3 px under. 13 px between the header and its shelf. On the phone, "See all" in the key colour
at `text-body` on the trailing side.

**Shelf** (`.shelf-grid`). A `grid-auto-flow: column` grid. Columns: `(100% − (n − 1) × gap) / n` where _n_ and the gap
are per breakpoint —

| Shelf         | below `lg` (phone and tablet) | `lg`–`xl` | `xl`–`2xl` | `2xl`–`3xl` | `3xl`   |
| ------------- | ----------------------------- | --------- | ---------- | ----------- | ------- |
| small lockup  | a fixed 298 px column, 10 gap | 3, 20     | 3, 20      | 4, 20       | 5, 20   |
| Today card    | 1                             | 2, 16     | 2, 16      | 3, 16       | 4, 16   |
| chart card    | 2, 20                         | 4, 24     | 5, 24      | 6, 24       | 8, 24   |
| category tile | a fixed 200 px column, 10 gap | 3, 20     | 4, 20      | 5, 20       | 6, 20   |
| event card    | a fixed 298 px column, 10 gap | 3, 20     | 3, 20      | 4, 20       | 5, 20   |
| screenshot    | one height, 12                | one, 20   | one, 20    | one, 20     | one, 20 |

Below `lg` the App Store does not share the column out: its lockup, event and category strips set a fixed
`grid-auto-columns` (298, 298 and 200 px in the Apps dump at 390 and 834) at 10 between, so a phone shows one lockup
column and 32 px of the next, and a tablet one and 216. From `lg` a column is its share of the row, as the formula above
says.

— with `grid-template-rows: repeat(var(--grid-rows), max-content)` and a 24 px row gap, so a lockup shelf is three rows
deep. The list scrolls on the inline axis with no scrollbar, `scroll-snap-type: x mandatory` and each item `snap-start`.
Every item bleeds 15 px on all sides (negative margin and matching padding) so a card's shadow is not clipped. From `lg`
the list is masked — `linear-gradient(90deg, transparent, black 15px, black calc(100% − 15px), transparent)` — and
paired with two paddles, 28 × 64, `rounded-sm`, at 6 px from the column's edges and vertically centred on the first
artwork, in the material `rgba(246,246,246,.48)` with `saturate(190%) blur(60px)` (dark: `rgba(40,40,40,.5)`), holding
an 8.5 × 30.5 chevron in the secondary label; `bg-muted` under the pointer, `bg-secondary` pressed, `opacity-0` and
`cursor-default` when there is nowhere to go, 250 ms linear. Below `lg` there are no paddles; the list bleeds to the
screen's edge with the gutter as its inline padding and `scroll-padding` of 10 px. Reduced motion turns the smooth
scroll off.

**Dots** (`.pagination-dots.on-dark-background`). From `xl` only, centred with the pill's foot 13 px above the card's
(26 tall at 501 in a card of 540, in the grouping dump): white at 25 % with `saturate(180%) blur(10px)`, 3 × 6 padding;
the list (`.pagination-dots__list`) `max-width: 160px; overflow: hidden; scroll-behavior: smooth` — seven 20 px dots in
view, scrolled to keep the current one in the middle where it can be — each dot a 20 px hit target whose 20 px disc is
scaled to 0.45 in white at 0.3 (0.4 under the pointer), the current one solid white, and the dot at an edge of the
window with more beyond it scaled to 0.3, as iOS's page control does.

**Small lockup** (`.small-lockup-item`, the App Store's app row). 64 px icon at `rounded-icon` with the artwork stroke;
16 px to the words; the name `text-title-3` semibold clamped at two lines; the subtitle `text-callout` secondary at one;
the View pill at the inline end with `.button-container`'s 16 px margin after it, so it ends 16 in from the row's end
(at 574 in a row of 300 to 653 at 1440). 353 px wide in a shelf column at 1440, 298 on a phone and a tablet — the same
parts at the same roles at every width. A **medium lockup** (a room page) sets an 80 px icon with the pill under the
words.

**Pill** (`.get-button`). `rounded-full`, `text-headline` bold (13 / 18, weight 700), 7 × 16 padding (32 px tall),
`background-color` transitions in 140 ms ease-out, 210 ms under the pointer. Four variants: `pill` — the key colour on 6
% of itself, 10 % under the pointer, 7 % pressed, the alphas ×1.33 in dark; `filled` — the key colour under white, 3 %
towards black under the pointer, 6 % pressed; `glass` — white at 25 % with `saturate(180%) blur(10px)`, 15 % under the
pointer, 20 % pressed, on artwork; `dark` — black at 25 %, 33 %, 25 %, on light artwork. The small pill (`text-subhead`
bold, 4 × 11) sits on chart cards. Nothing translates on press.

**Today card** (`.today-card`). 3:4 with a 600 px cap on height, `rounded-xl`, `shadow-sm`, on the tint, the artwork
covering it. Its foot is the App Store's layers: the protection layer — black at 18 % on the card material,
`blur(34px) brightness(.95) saturate(1.6) contrast(1.1)` — from 60 px above the words to the foot; the words in a 16 px
gutter — the eyebrow `text-callout` semibold at 56 % white, the title `text-header` bold (34 / 40), the description
`text-body` at 56 % 8 px under; then the chin, 80 px on black at 20 %, holding a 48 px icon, the name `text-title-3`
semibold, the line `text-callout` at 56 %, and the glass View pill. A 3-card row's first card stretches from `xl` and a
2-card row's first stretches between `xl` and `3xl`, so the row is one 683 and one 400 wide at 1440 with a 16 px gap.
Under a `hover:hover` pointer an `::after` scrim of `rgba(51,51,51,.3)` in `mix-blend-mode: soft-light` fades in over
210 ms ease-out and out over 100 ms. Nothing scales, nothing lifts.

**Hero carousel** (`.expanded-media`, read from the grouping page's DOM and stylesheet on 2026-09-06). One card the
column's width: `.container` at `rounded-xl` on a 1 px border of black at 10 % (white at 10 % in dark), no shadow,
`overflow: hidden`, 3:4 on the border box — 390 × 520 full-bleed and square on a phone, 524 × 699 on a tablet at the
gutter — and 1100 × 540 from `lg`. `.image-container` is painted in the artwork's colour (the publisher's tint through
the pair) and holds the picture at the card's height at its own ratio,
`position: absolute; inset-inline-end: 0; width: auto` from `lg` and centred below — never covering, so a portrait
screenshot stands whole. Apple's editorial art fills its card; a feed's screenshot is portrait and left 78 % of the card
flat tint at 1440 (2026-09-07), so under the picture AltShelf paints the card's own wash — the same screenshot as
`hero-fill`, `blur(40px) saturate(1.3)` at 1.2 scale covering the card, over the tint that shows while it loads — and
from `lg` a second screenshot stands beside the first at 20 px when the app has one. A card with no screenshot stands
the icon centred over a `hero-fill` of the icon, the App Store's product-icon glow. `.gradient` is the only layer over
it: a `backdrop-filter: blur(40px)` painted `linear-gradient(55deg, rgb(from --color r g b / .25), transparent 50%)`
under `saturate(1.5) brightness(.9)`, masked to the words' corner by
`radial-gradient(ellipse 127% 130% at 5% 100%, #000 18%, #000 24%, rgba(0,0,0,.66) 32%, transparent 40%), linear-gradient(51deg, #000, transparent 55%)`;
below `lg` the rotation is 0 and the mask `linear-gradient(0deg, #000 28%, transparent 56%)`. `.metadata-container` sits
absolute at the foot, 40 % wide with 40 px of start and bottom padding from `xl`, 50 % at 20 / 20 from `lg`, the column
and centred below, `text-wrap: pretty`: the eyebrow at the tall callout (12 / 17 semibold) at white .64 with 8 under (4
below `lg`), the title `text-header` bold at white .92 (`title-1` below `lg`), the subtitle 13 / 18 at white .64 with 8
above; then `.lockup-container` — 20 above, a 1 px hairline of white at .1, 20 of padding, 350 wide from `lg` (the
column below, 20 / 0 / 10, left-aligned) — the 64 px icon, 16, the name `text-title-3` semibold at two lines over the
line `text-headline` at white .64, and the pill: 15 / 20 bold, 7 × 16 — the App Store's `transparent-on-light`, black at
.25, rather than its `transparent` white at .25, because a feed's art is light as often as not and white on the glass
scored 2.25 over it (2026-09-07); the words' corner of the gradient carries black at .65 fading across the card under
the tint's quarter, so white on that pill reaches AA on white art. `tintPair` darkens the tint by the pill's rule, white
on the ground blended with white at .25. The eyebrow and the paragraphs blend `plus-lighter`. No protection layer and no
chin. The dots pill at the foot's centre. Behind the page's top, the **ambient background** (Task 34, re-measured at
2000 wide on 2026-09-07): one layer per card in an absolute box that is the whole content area right of the sidebar —
`main`, never the centred column, which clipped it to hard edges on a wide screen — the layer 16:9 of that box at 1.2
scale, 2088 × 1080 from (86, −90) at 2000 on both sites. The carousel is a one-column shelf with snapping and the
paddles; its list is full-bleed on a phone and padded by the gutter from `sm`, as every strip.

**Chart card** (Top Charts, read from the charts dump at three widths on 2026-09-06). `.container`: a flex column
centred in 24 px of padding with 10 between its parts, `rounded-2xl`, `bg-card`, `shadow-sm` and no ring; square from
`lg` and 9:10 below — 201 × 201 at 1440 in five columns at 24, 252 × 280 on a tablet in two at 20, 160 × 178 on a phone
in two at 20 — the content overflowing the padding a little when it must, as Apple's does. `.ordinal` absolute at 12 /
12, `text-title-1` semibold secondary (`title-3` on a phone). The icon two fifths of the content's width with 4 above —
61 at 1440, 82 on a tablet, 45 on a phone. The name 13 px semibold at a 1.1 line height clamped at two (`title-3` at 20
on a tablet); the line `text-subhead` secondary, 4 under. The small pill `text-subhead` bold at 7 × 16 (28 tall; the
tablet's 13 / 18 at 32), with `margin-top: auto`, so it sits at the foot when the card has room and packs with the rest
when not. A source card is this with one more subhead line — the trust word, then the flags — and the health dot before
it only when the feed is not healthy.

**Category tile** (Categories). 260 × 147 at 1440 (four across at 20), `rounded-lg`, a top-to-bottom gradient of the
category's tint lightened 10 % to itself, the name `text-title-2` bold in white at the bottom-left inset 16 px, an
optional `FEATURED` eyebrow `text-subhead` semibold above it, the category's glyph 64 px at the top-right.

**Category chip** (the Apps tab). 29 px, `rounded-md`, `bg-card`, `shadow-sm`, 6 × 10 padding, a 16 px glyph in the
category's tint and the label `text-body` semibold; one row that scrolls with no scrollbar, no paddles.

**Event card** (What's Happening). The eyebrow — `text-callout` semibold in the key colour, uppercase — above the card;
the card `rounded-xl`, `shadow-sm`, `bg-card`; 16:9 artwork with a gradient and, over it at the bottom-left, a
`text-subhead` semibold kicker at 56 %, `text-title-3` semibold title and a `text-callout` line clamped at one; a white
chin with the app's lockup — 48 px icon, `text-title-3` semibold, `text-callout` — and the pill. AltShelf's news card is
this, with the date as the eyebrow and the item's tint — the key colour when the feed sent none — where there is no
artwork, the named app's icon, else the source's, centred large on it (2026-09-07: 78 of 599 items carry no picture),
the shade from a quarter of the way down to black at .75 so a title on a light picture reads, and the chin only when the
named app is installable on the reader's store. An item the feed dates after now is **pinned** (CONTEXT.md): its eyebrow
is the word "Pinned" rather than a date, it leads its own source's news, and it is left out of the cross-source feeds
where a date in 2050 would sit first forever.

**Search card** (`.search-result`, read live on 2026-09-07 at 1440, 834 and 390). On the search page the results are
cards, not rows: `bg-card` (white at a tenth in dark), `rounded-3xl` (28, the theme's seventh App Store radius),
`shadow-md` (`0 3px 20px` at .08), 16 of padding; the 48 px icon, the name `text-body` bold, the line under it, the 64 ×
32 View pill at the end; then up to three screenshots at the card's thirds, 8 apart — 102 × 221 at 1440, 159 × 344 on a
tablet, 97 × 211 on a phone. Three columns of 353 at 24 × 20 at 1440, one column of 524 on a tablet and of 340 on a
phone. The page is titled "Results for “_word_”".

**Segmented control** (Top Charts' Free / Paid, `.segment-selector`). 34 px with 2 of padding around 30 px segments at
`text-body` semibold and 6 × 16, `rounded-full`, the ground `rgba(118,118,128,.12)`, the selected segment white
(`#2b2b2b` dark) on `0 3px 8px rgba(0,0,0,.12), 0 3px 1px rgba(0,0,0,.04)`. The trust filter and the appearance control
are this. On Top Charts the control row sits 16 under the title box from `lg` and 8 below it, and the grid 45 under the
row (the charts dump: the control at 70 and the grid at 149 at 1440, at 62 and 141 on a tablet, at 106 and 185 on a
phone).

**Menu chip** ("All Apps ⌄" on Top Charts). 29 px, `rounded-md`, `bg-card`, `shadow-sm`, `text-body` semibold with a 10
px chevron; it opens a UI SDK menu.

### 20.7 Motion

| What                    | How                                                                              |
| ----------------------- | -------------------------------------------------------------------------------- |
| Pill ground             | `background-color` 140 ms ease-out; 210 ms under the pointer                     |
| Card scrim              | `opacity` 210 ms ease-out in, 100 ms ease-in out; `hover:hover` only             |
| Section chevron         | `translate` 210 ms ease-out, 1 px along the inline axis                          |
| Paddles                 | `background-color, color, opacity` 250 ms linear                                 |
| Dots                    | `transform` 100 ms, `background-color` 300 ms; the pill's ground 630 ms          |
| Artwork                 | `opacity` 100 ms ease-in once loaded, from the placeholder `#ebebeb` / `#323232` |
| Sidebar row, chip, tile | nothing; the ground is instant, as the App Store's is                            |
| Nav bar title (phone)   | `opacity` 200 ms                                                                 |
| Page                    | nothing; it is there at once, on every device                                    |
| Tab bar's selection     | from tab to tab, 380 ms `cubic-bezier(0.32, 0.72, 0, 1)`; a press ends it        |
| Everything              | `motion-reduce:transition-none`; shelves `scroll-behavior: auto`                 |

Nothing scales, lifts or translates on press; the App Store's press is a darker ground.

A page slid in on a phone and an iPad until 2026-12-24. For the length of a view transition that pictures the page,
Safari on iOS 27 drops what lies behind the clock and the address bar. The selection is a view transition as well,
because each page has a tab bar of its own, but the page has no name in it, so the page stays live. With reduced motion
the selection does not move.

### 20.8 Pages

The App Store page each AltShelf page is, and the section order.

**`/` — Today.** The title "Today". Rows of Today cards from `featured`: two per row from `xl`, the first stretched; one
column below. Then sections, each `text-title-2` bold with a `text-body` lede and a row of two cards: the three largest
categories, and the newest sources. Then the lockup shelves of §19.7 in three rows: New and updated, Carried by the most
sources (ranked). Numbers as the ribbon. Empty catalogue: one empty state under the title.

**`/apps` — Apps.** The title "Apps" with the category chips under it. The hero carousel from `featured`, with the
ambient glow. "New and updated" as a three-row lockup shelf. "Top sources" as a chart-card shelf, ranked. One three-row
lockup shelf per category among the three largest. "What's happening" as an event-card shelf from `news(6)`. With a
word, the page is the App Store's search page (2026-09-07): the title "Results for “_word_”", the search cards in place
of everything under the title, the count as a visually hidden live region, a "Show more" pill below the cards while the
endpoint has a next page; clearing the field asks the server for the front again rather than an empty query. The results
rank the app named by the words first (§6); a card's picture that fails to load leaves no frame. Every shelf, chip and
result is the reader's store's.

**`/sources` — Top Charts.** The title "Sources", with the Submit pill at its end. A menu chip for the category and the
trust segmented control on one row. The chart-card grid ranked by apps carried on the reader's store, five across
at 1440. Pagination. Empty: "No sources yet". Submitting a source (§10) is a responsive dialog on this page — a centred
dialog from `sm`, a sheet below — opened by the pill, by the call to action under the grid, or by the address
`?submit=true`, which is what `/submit` now redirects to (2026-09-07).

**`/sources/[slug]` — the product page, for a publisher (2026-09-06).** Everything §20.9 says of an app's page, with the
source's data in it, so the two measure the same at every width: the tinted hero with the round mark at 128 and 194, the
name at the header role, the subtitle, the meta line "Developer · Online · 42 apps", Add and Share on the tint; then the
body at the product page's rhythm — the fact ribbon (apps, PAL, sideload, news, updated, trust, content) 13 under the
hero with the notice line under it (§9), the publisher's featured apps as Today cards 13 under the ribbon where the
screenshots sit, the description clamped at five lines, News as event cards with See all where What's New sits, Apps as
the three-row lockup shelf with See all, Information as the grid — the feed address with its copy control, then website,
trust, status, updated, apps — and the report link. Every count and shelf is the reader's store's, and no store control
sits on the page (2026-09-07). Nothing of the developer page's title row or the category page's carousel remains.

**`/sources/[slug]/apps` — a room.** The title, the search field trailing, the medium-lockup grid four across at 1440,
sixty a page.

**`/apps/[bundleId]` and the source's — the product page.** §20.9.

**`/news` and the source's — What's Happening.** The title; the event-card grid three across at 1440, the source's name
as the byline on the hub. The hub's feed holds the items of sources with something installable on the reader's store and
no pinned item; a source's own leads with its pinned items (2026-09-07).

**`/apps/[bundleId]` under a store the app cannot install.** The hero's Get gives way to "Not available on _store_" in
the meta's role, Available from says the same for that carrier, and More from is the store's (2026-09-07).

**`/apps/[bundleId]/versions` — Version History.** The title with the app's lockup as the lede; each version a
`bg-card rounded-xl` block with the version `text-title-3` semibold and the date `text-callout` secondary on one line,
the notes `text-body` clamped at three with a "more" control.

**`/about` and `/submit` — an article.** The title; the story's `article-layout`, a 66 % column from `xl`.

### 20.9 The product page

Measured from the TikTok and Procreate Pocket pages on 2026-09-05; the section order and the anatomy of each.

The **product hero**: a full-bleed band of the app's tint (ADR 0040) under the artwork blurred and darkened, 286 px tall
at 1440 with the words centred vertically; inset by the gutter: the icon 194 px at `rounded-icon` with the stroke on the
leading side, then a 24 px gap and the column of words — the name `text-large-title` bold at 34 / 40, the subtitle
`text-title-2` medium at 56 %, the meta line `text-body` ("Free · _clients_ · _n_ sources"), and the actions row with
the `filled` Get pill and the `glass` Share. Below `lg` the icon is 128 and the words wrap under it, centred on the
phone. The **information ribbon** under the hero: a row spread `justify-between` from `lg`, a snap strip below, each
item a `text-subhead` semibold label in uppercase secondary, a `text-title-2` semibold value, a `text-callout` secondary
sub. Then, in order: **screenshots** — one height of 539 px at 1440 (312 on the phone), `rounded-xl`, 20 px apart, in a
shelf with paddles and the lightbox, a device line under; **the description** — `text-body` at 1.38 line height clamped
at three with a "more" control in the key colour; **What's New** with the version and date in a column on the trailing
side from `lg`; **Available from** as small lockups with the source's round icon, version and health and a `filled` Get;
**Privacy and permissions** as `bg-card rounded-xl` cards; **Information** as the `dl` grid three across at 1440, each
term `text-body` secondary and value `text-body`; **More from _source_** as a three-row lockup shelf; the report link
`text-callout` secondary.

### 20.10 The review contract

The pass that closes the milestone captures every page at 320, 360, 375, 390, 430, 834 and 1440 px in both schemes and
places each beside the `apps.apple.com` page §20.8 names for it. What may differ is the key colour, the content and the
wordmark; everything else is a defect with a task. Two probes run with the captures (2026-09-07): every line of text is
measured against what is painted under it in the capture and must reach AA, and no page may overflow its width or clip a
strip's bleed. `layout.spec.ts`'s matrix moves its sidebar assertion to `sm`.

## Appendix A: what moves from `altsource`

| Today                                                                                                                                                                                                                                                                               | Becomes                                                                                                 |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `src/lib/validate.mjs`, `kinds.mjs`, `permissions.mjs`, `urls.mjs`, `resolve.mjs`, `schema.mjs`, `content.mjs`, `load.mjs`                                                                                                                                                          | `packages/core`                                                                                         |
| `src/lib/ipa.mjs`, `plist.mjs`, `adp.mjs`, `adp-archive.mjs`, `github.mjs`, `http.mjs`, `images.mjs`, `png.mjs`, `assets.mjs`, `sync.mjs`, `release.mjs`, `upstream.mjs`, `links.mjs`, `state.mjs`, `status.mjs`, `build.mjs`, `altstore-api.mjs`, `src/cli/*`, `bin/altsource.mjs` | `packages/cli`                                                                                          |
| `src/lib/brand.mjs`, `scripts/make-brand-assets.mjs`, `brand/fonts`                                                                                                                                                                                                                 | `sources/stix/brand` (STiX identity) and the pattern for `packages/ui/src/brand`                        |
| `schema/*.json`                                                                                                                                                                                                                                                                     | `packages/core/schema` (kept for editor autocompletion of content files) and `packages/registry/schema` |
| `site/src/components/*.astro`                                                                                                                                                                                                                                                       | `apps/web/components/storefront/*`                                                                      |
| `site/src/styles/global.css`                                                                                                                                                                                                                                                        | `packages/ui/src/styles/globals.css`                                                                    |
| `site/src/lib/*.mjs`, `site/src/data/*.mjs`                                                                                                                                                                                                                                         | `apps/web/data/*` and `packages/core/permissions`                                                       |
| `site/src/pages/*`                                                                                                                                                                                                                                                                  | `apps/web/app/(single)/*` and `(hub)/sources/[slug]/*`                                                  |
| `apps/`, `news/`, `assets/`, `source.meta.json`, `state/`                                                                                                                                                                                                                           | `sources/stix/`                                                                                         |
| `.github/workflows/sync.yml`, `links.yml`, `release.yml`                                                                                                                                                                                                                            | `stix-sync.yml`, `stix-links.yml`, `stix-release.yml`                                                   |
| `.github/workflows/deploy.yml`, `ci.yml`                                                                                                                                                                                                                                            | replaced by Vercel Git integration and `ci.yml`                                                         |
| `test/**` (194 tests)                                                                                                                                                                                                                                                               | rewritten as vitest suites in the owning package                                                        |
| the AltShelf spec and plans, written in `altsource`                                                                                                                                                                                                                                 | `docs/specs/` and `docs/plans/` here                                                                    |

## Appendix B: research artefacts

- `docs/research/2026-09-02-source-landscape/report.md` — the full report.
- `docs/research/2026-09-02-source-landscape/sources-table.md` — every URL with origin, count, kind, flags, notes; the
  registry seed.
- `docs/research/2026-09-02-source-landscape/stats.json` — the numbers quoted in §2.
- `docs/research/2026-09-02-source-landscape/ipasearch-sources.json` — ipasearch's source API snapshot.
- The 210 raw feed bodies and headers (39 MB) are kept outside this repository until milestone 2 adds them as the parser
  fixture corpus.
- The Apple HIG, App Store web anatomy and native-feel research behind M8 lives in the maintainer's private notes; every
  value it produced is in the M8 spec.
