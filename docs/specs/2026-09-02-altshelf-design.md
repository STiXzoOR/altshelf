# AltShelf — Design Spec

- **Date:** 2026-09-02
- **Status:** approved design, awaiting spec review
- **Repo:** `github.com/STiXzoOR/altshelf` (public, MIT), under the maintainer's own account for now; the `altshelf`
  GitHub name stays free for an organisation later. This document and the milestone plans were drafted in the
  predecessor repository and moved here during milestone 1.
- **Domain:** `altshelf.app`, bought through Vercel on 2026-09-02
- **Supersedes:** nothing. `2026-09-02-m8-storefront-design.md` and `2026-09-02-m9-finish-design.md` stay the
  authoritative source of every measurement, token, motion value and markup contract for the storefront; this spec
  references them and requires parity with them.

## 0. Decisions made in the design conversation

Every row was chosen by the user on 2026-09-02. The reasoning is kept so contributors understand why.

| Decision                             | Choice                                                                                                                                                                                                                                                                                                                                                                                                                | Why                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Where the list of sources comes from | A curated registry in the repo is the only gate. Two automated feeders propose entries through pull requests: a public submit form and a weekly discovery crawler. Nothing appears on the site until a maintainer merges.                                                                                                                                                                                             | Safety without a moderation backend; the review is a pull request.                                                                                                                                                                                                                                                                            |
| Which sources are admitted           | All of them, including cracked-app libraries and adult sources, with trust labels, content flags, a notice dialog before entering flagged sources and apps, blurred sensitive content, and a block flag that removes a source in one deploy.                                                                                                                                                                          | The user wants the complete picture, with informed consent instead of exclusion.                                                                                                                                                                                                                                                              |
| What happens to STiX Apps            | Its content moves into the monorepo as one source. The hub renders it like any other source. The old repository is retired but its feed URLs keep working through a mirror.                                                                                                                                                                                                                                           | One codebase; nothing that works today breaks.                                                                                                                                                                                                                                                                                                |
| Per-source pages                     | Every source page in the hub is the storefront built in M8/M9, rendered for that source, and the same app runs standalone for a single source.                                                                                                                                                                                                                                                                        | The user wants "the same App Store replica" for every source, and a deployable template for maintainers.                                                                                                                                                                                                                                      |
| Repo                                 | A fresh repository named `altshelf`, not a restructure of `altsource`.                                                                                                                                                                                                                                                                                                                                                | Clean name and history; the feeds move to a domain.                                                                                                                                                                                                                                                                                           |
| Name and domain                      | AltShelf, `altshelf.app`. The repo lives at `STiXzoOR/altshelf` for now. The npm scope `@altshelf` and the GitHub name `altshelf` were free on 2026-09-02, and the domain was bought the same day.                                                                                                                                                                                                                    | A shelf is where you browse; "alt" without the AltStore mark; the UI already has shelves. Every single-word `.app` tried was taken.                                                                                                                                                                                                           |
| Licence                              | MIT                                                                                                                                                                                                                                                                                                                                                                                                                   | Frictionless for contributors; matches altsource-viewer whose dictionaries we reuse.                                                                                                                                                                                                                                                          |
| Framework                            | Next.js App Router with React, TypeScript, Tailwind 4, shadcn.                                                                                                                                                                                                                                                                                                                                                        | Server rendering with cache components for tens of thousands of pages; server actions for the submit flow; shadcn is copy-in so every component bends to the App Store anatomy.                                                                                                                                                               |
| Primitive library                    | Base UI, from the start. No Radix anywhere.                                                                                                                                                                                                                                                                                                                                                                           | shadcn's direction and the maintainer's existing monorepo.                                                                                                                                                                                                                                                                                    |
| shadcn style                         | Luma, the round and spacious style, with Hugeicons.                                                                                                                                                                                                                                                                                                                                                                   | Closest to iOS. Hugeicons is the icon set already used in M6–M9; Lucide is not used.                                                                                                                                                                                                                                                          |
| Package manager                      | pnpm 12                                                                                                                                                                                                                                                                                                                                                                                                               | Rust-based, current.                                                                                                                                                                                                                                                                                                                          |
| TypeScript                           | 7 (native compiler)                                                                                                                                                                                                                                                                                                                                                                                                   | Speed. Tools that still need the JavaScript compiler API run TypeScript 6 as a documented per-tool fallback.                                                                                                                                                                                                                                  |
| Linting and formatting               | oxlint and oxfmt                                                                                                                                                                                                                                                                                                                                                                                                      | Speed and one config. No ESLint, no Prettier.                                                                                                                                                                                                                                                                                                 |
| Data                                 | Postgres on Neon, Drizzle ORM, indexer on a Vercel cron.                                                                                                                                                                                                                                                                                                                                                              | A quarter of feeds are offline at any moment and 40 % send no CORS headers, so a server-side fetcher and a store are mandatory.                                                                                                                                                                                                               |
| Client data                          | TanStack Query for search-as-you-type and infinite lists. tRPC is not used.                                                                                                                                                                                                                                                                                                                                           | Server components and server actions already give typed calls; the public API is plain route handlers with zod schemas.                                                                                                                                                                                                                       |
| Forms                                | react-hook-form with zod through shadcn's Field components.                                                                                                                                                                                                                                                                                                                                                           | Standard, accessible, typed.                                                                                                                                                                                                                                                                                                                  |
| Open Graph images                    | Takumi rendering ogimagecn-style components.                                                                                                                                                                                                                                                                                                                                                                          | Native renderer with the `next/og` API; shadcn-styled components.                                                                                                                                                                                                                                                                             |
| Modules                              | No barrel files, no `index.ts`, anywhere. Every package lists modules one by one in its `exports` map; the UI package is imported per component.                                                                                                                                                                                                                                                                      | Tree shaking and code splitting; fast on phones.                                                                                                                                                                                                                                                                                              |
| UI package                           | `packages/ui` from day one, scaffolded with shadcn's monorepo init.                                                                                                                                                                                                                                                                                                                                                   | Shared by hub and single-source mode; contributors add components with the CLI.                                                                                                                                                                                                                                                               |
| Dependency alignment                 | A pnpm catalog is the single version source; syncpack is not used.                                                                                                                                                                                                                                                                                                                                                    | The maintainer's existing monorepo shows the catalog does the job alone.                                                                                                                                                                                                                                                                      |
| Component gallery                    | Storybook 10 in the web app, stories in the UI package.                                                                                                                                                                                                                                                                                                                                                               | Proven in the maintainer's existing monorepo; stories double as tests and as the visual-regression target.                                                                                                                                                                                                                                    |
| Dark mode                            | Class-based `.dark` through next-themes; tokens as `:root` and `.dark` pairs, M8 values verbatim.                                                                                                                                                                                                                                                                                                                     | One declaration pattern for shadcn and our tokens.                                                                                                                                                                                                                                                                                            |
| Phone sheets                         | Base UI Drawer. No vaul.                                                                                                                                                                                                                                                                                                                                                                                              | vaul depends on Radix Dialog.                                                                                                                                                                                                                                                                                                                 |
| Design system document               | `DESIGN.md` per Google's spec at the root, tokens generated from `globals.css`, linted and diffed in CI, published at `altshelf.app/design.md` with `brand.css` as Vercel does.                                                                                                                                                                                                                                       | Agents and contributors get the design system without reading code.                                                                                                                                                                                                                                                                           |
| Scope discipline                     | Nothing in this spec is deferred. Every item has a milestone.                                                                                                                                                                                                                                                                                                                                                         | The user's instruction.                                                                                                                                                                                                                                                                                                                       |
| Nothing hand-rolled                  | Where a maintained library does a job properly, use it. Hand-write only what no library provides, or what a library would cost more in bundle than it saves in code. Dates are Day.js, colour spaces are culori, globs are picomatch, property lists are `plist`, image headers are `image-size`, class merging is `cn`. Every dependency added under this rule carries its reason in the section that introduces it. | Transcribed colour matrices, hand-written date parsers and home-made glob-to-RegExp are unreviewable and quietly wrong; the bundle caveat is what stops it becoming an excuse to add anything. Added by the user on 2026-09-03.                                                                                                               |
| Localisation                         | `next-intl`, with a hidden `[locale]` segment: the default locale has no prefix, every other locale does. Message catalogues per locale, formatting through `next-intl`'s `Intl` wrappers, and no second formatting library in the bundle.                                                                                                                                                                            | The catalogue already contains sources and apps written in many languages, and Next.js 16.3 exposes `params` in a way that makes a hidden-prefix segment straightforward. Added by the user on 2026-09-03; delivered in milestone 5 (§18).                                                                                                    |
| Where a source was found             | `origins` enumerates every directory a source has been observed in, including the third-party aggregators the design conversation had not seen yet — `ipasearch`, `zeejb`, `luh-99`, `altsource-viewer`, `onejailbreak`, `altstore-io`, `idevicecentral`, `sidestore-docs`. Provenance only; it never affects trust or flags.                                                                                         | The seed found 213 of its 287 sources through ipasearch alone. Collapsing those to `seed` would leave the milestone 6 crawler unable to tell a source it has already seen through a directory from a new one, so it would re-propose them every week. Added by the user on 2026-09-03 (ADR 0029).                                             |
| Where the registry lint runs         | `pnpm registry:lint`, a workspace script, rather than an `altshelf` sub-command. The lint, the schema and the loader stay in the private `@altshelf/registry`.                                                                                                                                                                                                                                                        | `@altshelf/cli` is published and `@altshelf/registry` is not, so the published CLI cannot import it: bundling breaks declaration emit and declaring it would publish a package npm cannot install. The lint is repository tooling, not the general maintainer tool the other eleven commands are. Added by the user on 2026-09-03 (ADR 0030). |
| Fidelity                             | Pixel parity with the current Astro site at every breakpoint, proven by screenshots, before the Astro site retires.                                                                                                                                                                                                                                                                                                   | The user's instruction: "pixel perfect just like we did with this repo".                                                                                                                                                                                                                                                                      |
| The key colour                       | AltStore's teal, `#0f7e82` light and `#6fb49f` dark, not iOS system blue. Its provenance is AltStore's own asset catalog and website. Parity is measured with the key colour normalised on both sides, because it appears on every gated screen.                                                                                                                                                                      | AltShelf is a hub over the AltStore ecosystem and should read as part of it. The teal also measures better: `#0f7e82` on white is 4.85, full AA, where `#007aff` reached only 4.02, AA-large. Added by the user on 2026-09-03 (ADR 0031).                                                                                                     |
| Token names                          | shadcn's, not the iOS semantic set. Values stay the M8 measurements verbatim; only the names change. Four old tokens dissolve into Tailwind opacity modifiers and five are kept for concepts shadcn does not model.                                                                                                                                                                                                   | Registry components read `--background`, `--muted-foreground` and `--border` directly, so mapping onto those names means they work unmodified rather than being overridden by a parallel vocabulary. Renaming is free for parity, which binds values only. Added by the user on 2026-09-03.                                                   |
| Sidebar state                        | shadcn's `sidebar` is adopted, but its `sidebar_state` cookie is removed and open state goes through `use-preference` and localStorage.                                                                                                                                                                                                                                                                               | The registry's RSC example reads that cookie in the layout, which would make every page dynamic and defeat §7.2's static shell. §7.3 already puts every other preference in localStorage. Added by the user on 2026-09-03 (ADR 0032).                                                                                                         |
| Colour notation                      | Every colour token is stored in `oklch()`, converted from the M8 measurements by culori, with a test asserting each one round-trips to the same 8-bit sRGB value.                                                                                                                                                                                                                                                     | The parity gate compares rendered pixels, not stylesheet text, so notation is invisible to it — and all thirty-two measured colours round-trip losslessly at three decimals, which makes the earlier "not converted to oklch" caution unfounded. Added by the user on 2026-09-03 (ADR 0033).                                                  |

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
  packages/ui           @altshelf/ui: shadcn (Luma, Base UI, Hugeicons) + storefront components + tokens + stories
  packages/core         @altshelf/core: feed format; published to npm
  packages/db           @altshelf/db: Drizzle schema, Neon client, migrations
  packages/indexer      @altshelf/indexer: fetch, normalise, upsert, health
  packages/registry     @altshelf/registry: registry/sources/*.json, schema, lint, declined list
  packages/cli          @altshelf/cli: maintainer commands (today's altsource) + index, registry, discover, health; published to npm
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
| Base UI (`@base-ui/react`)                                   | 1.7, including its Drawer                                                 |
| Hugeicons (`@hugeicons/react`, `@hugeicons/core-free-icons`) | 1.1 / 4.3                                                                 |
| zod                                                          | 4.5                                                                       |
| react-hook-form / @hookform/resolvers                        | 7.87 / 5.9                                                                |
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
| size-limit                                                   | 13.0                                                                      |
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
     "./storefront/*": "./src/storefront/*.tsx",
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
6. **The same script block in every package**, verbatim: `typecheck` (`tsc --pretty --noEmit`; in `web`,
   `next typegen && tsc --pretty --noEmit`) and `test`. Linting and formatting are root-level only: oxlint and oxfmt
   each walk the whole tree in one pass, so a per-package script would re-walk the same files and hide that the root
   config is the only config.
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

| Gate                     | Tool                                                            | Runs                                                  |
| ------------------------ | --------------------------------------------------------------- | ----------------------------------------------------- |
| Lint                     | oxlint, the only linter                                         | pre-commit on staged files, CI                        |
| Format                   | oxfmt, the only formatter                                       | pre-commit, CI `--check`                              |
| Types                    | `tsc --noEmit` per workspace via `turbo typecheck`              | pre-push, CI                                          |
| Dead code and deps       | knip                                                            | CI                                                    |
| Unit and component tests | vitest 4 per workspace, shared preset from `tooling/vitest`     | CI                                                    |
| Stories as tests         | Storybook addon-vitest, addon-a11y                              | the end-to-end workflow, where a browser is installed |
| End to end and visual    | Playwright, Chromium and WebKit                                 | CI                                                    |
| Performance              | Lighthouse CI with `budgets.json`; size-limit on client bundles | CI                                                    |
| Conventions              | tests under `apps/web/__tests__/conventions/` (§15)             | CI                                                    |

**`.oxlintrc.json`** at the root, ported from the maintainer's next-apps monorepo so one rule set governs both projects:
seventy-odd rules, three overrides — the Next.js rules scoped to source files, and end-to-end tests and stories exempt
from `no-empty-pattern` and `rules-of-hooks` — and the AltShelf-specific additions below. The two `vitest` rules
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
- **Renovate** with grouped weekly updates, groups for Next.js, shadcn and Base UI, Drizzle, and tooling; automerge for
  patch-level dev dependencies once CI is green; lockfile maintenance weekly. The pnpm release cooldown applies on top.

### 3.5 Repository hygiene

Root files, all present from milestone 1: `README.md`, `LICENSE` (MIT), `CONTRIBUTING.md` (five-minute local setup, how
to add a source, how to add a component, how to run the parser corpus, the `check` gate), `CODE_OF_CONDUCT.md`
(Contributor Covenant 2.1), `SECURITY.md` (contact address, takedown process), `AGENTS.md` with `CLAUDE.md` symlinked to
it, `CONTEXT.md` (domain vocabulary: source, feed, app, listing, version, kind, trust, flag, origin, canonical),
`DESIGN.md` (§8.5; also records the preset code and links the drift ledger), `.editorconfig`, `.node-version`, `.npmrc`,
`.oxlintrc.json`, `.oxfmtrc.jsonc`, `lefthook.yml`, `commitlint.config.mjs`, `renovate.json`, `turbo.json`,
`pnpm-workspace.yaml`, `knip.json`, `lighthouserc.json`, `budgets.json`, `.mcp.json` (next-devtools, shadcn and Vercel
MCP servers for contributors using agents), `.vscode/settings.json` and `.vscode/extensions.json` (oxc, Tailwind,
Playwright).

**`AGENTS.md`** exists at the root and in every package, in a fixed five-part shape: one-paragraph identity including
what the package is not; public surface, the `exports` map in prose; when to use; "before building new X, check here";
anti-patterns. The root file adds the command table, the per-workspace routing table, the twelve workspace rules, and
the pattern index. Package files extend the root rules and never duplicate them.

**`docs/patterns/`**, written as imperative rules with GOOD and BAD pairs cited from real files, read before
implementing: `code-style.md` (named signature types, and when destructuring is allowed), `index-files.md` (the barrel
ban and its reasons), `components.md` (Base UI and shadcn, Tailwind, `cn()`, `data-slot`, React 19), `design-system.md`
(tokens, the M8 measurements, the drift ledger), `data.md` (server-first, `use cache`, tags, the repository interface),
`forms.md` (react-hook-form, zod, Field), `testing.md` (vitest, MSW, Testing Library, where tests live), `feeds.md`
(parser variants and how to add one), `registry.md` (fields, trust, flags, review checklist), `storefront-parity.md`
(how parity screenshots are taken and compared). Also `docs/adr/` with a template and one ADR per decision in §0,
`docs/security/pnpm-audit-notes.md`, and `docs/ui-drift/` (§8.1).

`.github/`: `CODEOWNERS`, `PULL_REQUEST_TEMPLATE.md`, `FUNDING.yml`, `SUPPORT.md`, issue forms `bug.yml`, `feature.yml`,
`source.yml` (the manual "add a source" path with the submit form's fields) and `report.yml` (report a source or app),
and the workflows in §3.6.

### 3.6 CI workflows

| Workflow           | Trigger                                               | Does                                                                                                                                                                                                                                                                          |
| ------------------ | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ci.yml`           | pull request, push to main                            | pnpm install with cache, `turbo run lint:check format:check typecheck test build --affected`, knip, barrel and index-file ban, size-limit, `design.md lint`, `design.md diff` against main with a comment when `DESIGN.md` changes, `build-storybook` uploaded as an artefact |
| `e2e.yml`          | pull request, push to main                            | Postgres service container, `altshelf index --from-fixtures` to seed, build, Playwright Chromium and WebKit including visual regression against the built Storybook and the pages, upload traces and screenshots                                                              |
| `lighthouse.yml`   | Vercel preview deployment succeeded                   | Lighthouse CI against the preview URL for `/`, `/apps`, one app page, one source page; fails on budgets                                                                                                                                                                       |
| `registry.yml`     | pull request touching `packages/registry/registry/**` | registry lint; fetches each changed source and comments name, id, app count, kind, warnings, first ten apps, flags detected                                                                                                                                                   |
| `discover.yml`     | weekly, manual                                        | the discovery crawler (§11)                                                                                                                                                                                                                                                   |
| `health.yml`       | daily                                                 | opens or updates the "Sources failing for 7 days" issue (§11.3)                                                                                                                                                                                                               |
| `release.yml`      | push to main                                          | changesets: opens the version pull request, publishes to npm with provenance on merge                                                                                                                                                                                         |
| `stix-sync.yml`    | every 6 hours                                         | today's `sync.yml` against `sources/stix`, commits with the App identity                                                                                                                                                                                                      |
| `stix-links.yml`   | weekly                                                | today's `links.yml`                                                                                                                                                                                                                                                           |
| `stix-release.yml` | manual                                                | today's `release.yml` (own-app pipeline)                                                                                                                                                                                                                                      |
| `mirror-feeds.yml` | Vercel production deployment succeeded                | pushes `apps/web/public/feeds/stix/` to the old repository's Pages branch (§13.4)                                                                                                                                                                                             |

Deploys are Vercel's Git integration: every pull request gets a preview, main is production. No deploy step in Actions.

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

| Module             | Contract                                                                                                                                                                                                                                                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core/parse`       | `parseFeed(input: Uint8Array \| string, { url }): ParseResult`. Sniffs the body (BOM, leading whitespace, HTML), parses JSON5, maps every known variant to the canonical shape, and returns `{ source, apps, news, warnings }`. Never throws on a variant; throws `FeedError` with a reason code only when the body is not a feed. |
| `core/schema`      | zod schemas for the canonical shape: `Source`, `App`, `Version`, `News`, `Permissions`, `Screenshot`. Types inferred from them are the types the rest of the monorepo uses.                                                                                                                                                        |
| `core/source-id`   | `normalizeSourceId(url): string` per §2. Also `slugify(name): string` for registry slugs.                                                                                                                                                                                                                                          |
| `core/kinds`       | `versionKind(version): 'pal' \| 'ipa'`, `appKinds(app): Set<Kind>`, `sourceKind(source): 'pal' \| 'classic' \| 'mixed'`. PAL when the version has a `marketplaceID` on its app and the download URL is an ADP directory, manifest, or an opaque path; IPA when the URL ends in `.ipa`.                                             |
| `core/deep-links`  | builders for the three schemes and the universal link, per §2.                                                                                                                                                                                                                                                                     |
| `core/permissions` | the entitlement and privacy dictionaries ported from M6 (MIT, attributed in `THIRD_PARTY.md`), plus `describeEntitlement`, `describePrivacyKey`, and the collapse rule for unknown keys from M9.                                                                                                                                   |
| `core/validate`    | the maintainer validator from `src/lib/validate.mjs` (E01–E19, W01–W08), operating on the canonical shape.                                                                                                                                                                                                                         |
| `core/categories`  | the documented lowercase set plus `other`; `normalizeCategory(value)` lowercases and maps synonyms.                                                                                                                                                                                                                                |
| `core/colors`      | `parseTint('#RRGGBB' \| 'RRGGBB')`, `readableTint` from M6.                                                                                                                                                                                                                                                                        |
| `core/dates`       | `parseFeedDate(value): Date \| null` tolerant of ISO with up to seven fractional digits, unpadded months, and plain `YYYY-MM-DD`.                                                                                                                                                                                                  |

### 4.1 Normalisation rules

Every rule below is a test case in the corpus suite and produces a named warning when applied.

| Input                                                                                                                                                                   | Canonical                                                                                          | Warning                                     |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| App with top-level `version`, `versionDate`, `versionDescription`, `downloadURL`, `size` and no `versions[]`                                                            | one `Version` synthesised from the legacy keys                                                     | `legacy-version`                            |
| Both legacy keys and `versions[]`                                                                                                                                       | `versions[]` wins; legacy keys dropped                                                             | `legacy-and-versions`                       |
| `permissions: [{type, usageDescription}]`                                                                                                                               | mapped into `appPermissions.privacy` when the type is a privacy key, otherwise into `entitlements` | `legacy-permissions`                        |
| `screenshotURLs: [string]`                                                                                                                                              | `screenshots: [{ device: 'iphone', url }]`                                                         | `legacy-screenshots`                        |
| `screenshots` as strings, objects, mixed, or `{iphone, ipad}` dict                                                                                                      | `Screenshot[]` with `device`, `url`, optional `width`, `height`                                    | `screenshot-shape`                          |
| `marketplaceID` number                                                                                                                                                  | string                                                                                             | `marketplace-id-number`                     |
| `size` string                                                                                                                                                           | integer                                                                                            | `size-string`                               |
| `tintColor` without `#`                                                                                                                                                 | `#RRGGBB` uppercase                                                                                | `tint-no-hash`                              |
| `date` in an odd format                                                                                                                                                 | ISO string                                                                                         | `date-format`                               |
| Duplicate `bundleIdentifier` inside one feed                                                                                                                            | first occurrence kept, later ones dropped                                                          | `duplicate-bundle`                          |
| `category` capitalised or unknown                                                                                                                                       | normalised or `other`                                                                              | `category`                                  |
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
serverless function has no folder to read and shipping 285 files into it so that it could re-read them every six hours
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
| `catalog`      | `bundle_id`                              | `canonical_source_id`, `source_ids[]`, `source_count`, `name`, `icon_url`, `tint`, `category`, `kinds[]`, `latest_date`, `flags[]` (union of the carrying sources' flags), `min_trust_rank`, `search tsvector generated`                                                                                                                                                                                                                      |
| `fetch_log`    | serial                                   | `source_id`, `at`, `status`, `http_status`, `bytes`, `duration_ms`, `warnings jsonb`, `changed`                                                                                                                                                                                                                                                                                                                                               |
| `image_health` | `url`                                    | `status`, `checked_at`, `content_type`, `width`, `height`                                                                                                                                                                                                                                                                                                                                                                                     |

Indexes: GIN on both `search` columns; `pg_trgm` GIN on `apps.name` and `catalog.name`; btree on `catalog.latest_date`,
`catalog.category`, `sources.next_fetch_at`, `apps.category`.

**Canonical listing rule.** For a bundle id carried by several sources, the canonical source is the one with the highest
trust rank (`official` > `developer` > `community` > `unverified`); ties go to the newest latest version date, then to
the source with more apps. The app page shows the canonical listing's text and artwork and lists every carrying source
with its own version, kind and install link.

**Search.** `websearch_to_tsquery('simple', q)` over `catalog.search` ranked by `ts_rank_cd` with a trust boost, unioned
with a trigram similarity match on `name` above 0.3 for typos. Filters: kind, category, source, flags, trust. Results
are catalog rows, so one row per app.

Tests run on PGlite with the real migrations. A `db/test` export gives `withTestDb(fn)`.

## 7. Web app: `apps/web`

### 7.1 Routes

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
  (single)/                          the same pages rooted at / in single-source mode
  api/v1/sources/route.ts            GET list
  api/v1/sources/[slug]/route.ts     GET one, with apps
  api/v1/apps/[bundleId]/route.ts    GET canonical plus carriers
  api/v1/search/route.ts             GET ?q= filters, pagination
  api/cron/index/route.ts            GET, `Authorization: Bearer $CRON_SECRET`
  api/health/route.ts                GET, database and last index run
  opengraph-image.tsx                per route where relevant
  manifest.ts, robots.ts, sitemap.ts
public/feeds/stix/                   built from sources/stix at deploy
public/design.md, public/brand.css  copied by `design:sync` at build (§8.5)
proxy.ts                             single-source mode rewrites (§7.9)
```

Route groups pick the shell: `(hub)` renders the sidebar and tab bar with Home, Apps, Sources, News and Settings;
`(single)` renders Home, Apps, News and Settings exactly as today's site. Feature code lives in `modules/<feature>/` per
§3.2; `app/` holds only pages, layouts, loading, error and route handlers.

### 7.2 Rendering

`cacheComponents: true`. Each page is a static shell prerendered at build. Data sections are async server components or
functions marked `'use cache'` with `cacheLife('hours')` and `cacheTag(...)`:

| Data                                                        | Tags                                                                                                          |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Home shelves, sources directory, news list, category counts | `catalog`                                                                                                     |
| Source page and its lists                                   | `source:<slug>`                                                                                               |
| Canonical app page                                          | `app:<bundleId>`, plus `source:<slug>` for each carrier                                                       |
| Search results                                              | not cached at the page level; the route handler sets `Cache-Control: s-maxage=60, stale-while-revalidate=300` |

The indexer calls `revalidateTag` for every source it changed and for the bundle ids whose rows changed, and `catalog`
when any changed, so a source that updates shows within a minute of its fetch and nothing else re-renders. No page reads
cookies or headers, so nothing is dynamic except search and the submit action; visitor preferences are applied on the
client (§7.3).

App and source pages are not enumerated in `generateStaticParams`; they render on first request and are cached under
their tags. The first request after a deploy is the only cold render.

Navigation: `<Link>` prefetch is on for shells; React's `ViewTransition`, enabled through Next's
`experimental.viewTransition` flag while it is experimental and reached through the `view-transition` wrapper in §8.2,
wraps the icon and title on rows and the hero so list to detail animates where supported, with the document View
Transitions API that today's Astro site uses as the fallback; `prefers-reduced-motion` turns it off, as in M8.

### 7.3 Client state contract

Unchanged from M8 §4 and M9, plus sensitive content and notices:

| Preference                                                            | Storage                                                 | Applied by                                              | Markup                                   |
| --------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------- |
| Store: `all`, `pal`, `classic`, `sidestore`                           | `localStorage.store`                                    | inline head script before paint sets `html[data-store]` | `data-stores`, `data-store-only`         |
| Appearance: system, light, dark                                       | next-themes (`attribute="class"`, `storageKey="theme"`) | next-themes' inline script                              | `.dark`, `.light`, `color-scheme`        |
| Sensitive content: blur, show                                         | `localStorage.nsfw`                                     | inline head script sets `html[data-nsfw]`               | `data-nsfw` on cards, icons, screenshots |
| Notices: per label class `unverified`, `tweaked`, `jailbreak`, `nsfw` | `localStorage.notices` (JSON of dismissed classes)      | `NoticeGate` client component after mount               | none                                     |

The inline script is one `<script>` with an `id` in the root layout, twenty lines, no dependencies.

### 7.4 Search and browse

`/apps` reads `q`, `store`, `category`, `source`, `flags`, `trust`, `sort` from the URL through nuqs, so every view is a
shareable link and the first page is server-rendered. The client search field and the infinite list use TanStack Query
(`@tanstack/react-query` 5.102) against `/api/v1/search` with a 150 ms debounce, request cancellation, and
`keepPreviousData`. The query client is created per request on the server and hydrated on the client with
`HydrationBoundary`, so the first page needs no extra fetch.

### 7.5 Images

`next/image` everywhere. `images.remotePatterns` allows any HTTPS host; `minimumCacheTTL` is 30 days;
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
Open Graph images are generated per app and per source with Takumi (`takumi-js`, native on Vercel's Node runtime)
rendering ogimagecn-style components: icon on the tint, name, developer, "Available from N sources" or the source's app
count, the AltShelf mark. `sitemap.ts` lists sources, canonical apps and news; `robots.ts` disallows `/api/`.

### 7.8 Public API

`/api/v1/*` returns JSON validated by zod response schemas shared with the docs page at `/about#api`. Responses carry
`Cache-Control: public, s-maxage=300, stale-while-revalidate=3600` and `Access-Control-Allow-Origin: *`. Rate limited
per IP through `@vercel/firewall` `checkRateLimit`. No write endpoints.

### 7.9 Single-source mode

Two environment variables: `ALTSHELF_MODE=single` and `ALTSHELF_SOURCE_URL=<feed>`. In this mode there is no database:
`proxy.ts` rewrites `/`, `/apps`, `/apps/*`, `/news` to the `(single)` group, whose data layer is `data/single/*`,
fetching the feed under `'use cache'` with `cacheLife('hours')` and parsing it with core. The catalogue repository
interface in `data/repository` has two implementations, `db` and `feed`; every page depends only on the interface. The
README has a "Deploy your own" button with the two variables prefilled. Hub navigation, submit, sources and the public
API are not present in this mode.

### 7.10 Performance budgets

`budgets.json` for Lighthouse CI and `size-limit` for client bundles, checked on every pull request:

| Metric                                                                | Budget                                                                                                                                                                                                   |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LCP, mobile emulation, `/`, `/apps`, app page, source page            | 2.5 s                                                                                                                                                                                                    |
| CLS                                                                   | 0.1                                                                                                                                                                                                      |
| Total blocking time                                                   | 200 ms                                                                                                                                                                                                   |
| Client JavaScript per route, gzipped, excluding the framework runtime | 60 KB (measured from milestone 5, when routes exist; Turbopack's flat content-hashed chunks cannot be separated from the runtime by a glob, so the foundation ships a 200 KB whole-bundle guard instead) |
| Framework runtime, gzipped                                            | as shipped by Next.js; tracked, not budgeted                                                                                                                                                             |
| Images per above-the-fold viewport                                    | 400 KB                                                                                                                                                                                                   |
| Lighthouse accessibility category                                     | 0.95, with `color-contrast` reported as a warning                                                                                                                                                        |

The accessibility floor is 0.95 rather than 1.0 for one reason, and only one. §8.3 holds three measured Apple values to
a documented 3:1 contrast floor — `secondaryLabel` at 3.44, `systemRed` at 3.57, the key colour on the card tint at 4.34
— because AA and Apple's own values cannot both be true, and parity was chosen. Lighthouse scores `color-contrast`
against 4.5 with no notion of `prefers-contrast: more`, which lifts the secondary label to 10.83 light and 13.08 dark.
Losing that one audit costs exactly 0.05, so 0.95 is the score a fully accessible AltShelf page produces and anything
below it is a real regression. The audit stays in the report as a warning rather than being switched off, so a _new_
contrast failure is still visible to a reviewer.

Vercel Speed Insights and Analytics are installed for field data.

### 7.11 PWA and accessibility

The M8 §2.3 head, manifest and touch icon carry over, with `manifest.ts` and the AltShelf icon. Accessibility rules from
M6, M8 and M9 stay binding: skip link, visible focus, ARIA tabs and dialogs, `readableTint`, reduced motion, `aria-live`
for filters and search counts, increased contrast and reduced transparency media queries. axe runs in component tests
and Playwright.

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
load-bearing: the preset carries `font: inter`, and applying it would replace the system stack and break the `--u`
Dynamic Type unit that every type size in §8.3 is built from. After init, the font declarations in `globals.css` are
rewritten to the literal system stack, because `@theme inline` cannot resolve runtime variables.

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
(Base UI's Drawer: swipe-to-dismiss, snap points, nested stacking), `sheet`, `popover`, `tooltip`, `tabs`,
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
by a convention test, so a dialog opened after a drawer never reads as a different product.

Hooks at `hooks/<name>`: `use-mobile` exporting `useIsMobile` (`(max-width: 639.98px)`), `useIsTablet` (`640px` to
`1023.98px`) and `useIsBelowDesktop` (`(max-width: 1023.98px)`), three non-overlapping ranges, with the reason recorded
that a drawer is a phone affordance and an iPad in portrait is 768 px; `use-prefers-reduced-motion`;
`use-scroll-collapse` (the M8 large-title observer); `use-store` and `use-preference` (localStorage-backed through
usehooks-ts `useLocalStorage` with `initializeWithValue: false`); `use-tab-bar-hide`; `use-copy`; `use-share`.
usehooks-ts is used directly at call sites otherwise; the breakpoint module is the only wrapper. Where a usehooks-ts
hook is deliberately not used, the reason is written beside the replacement.

**Responsive modal family** at `components/responsive-dialog` and `components/responsive-alert-dialog`, ported from the
maintainer's existing monorepo. One tree for the caller; a centred Base UI Dialog at 640 px and above, a Base UI Drawer
below. Every part (`Content`, `Header`, `Title`, `Description`, `Body`, `Footer`, `Trigger`, `Close`) renders its
shell's own primitive and adds nothing; Title and Description must come from the wrappers because each primitive
registers with its own root. A `DialogStateProvider` wraps both branches so a child closes the modal through
`useDialogContext()` without knowing its shell. A shell-stack context accumulates `open` across every enclosing
responsive shell, plain and alert both, and the content sets `overlayProps={{ forceRender: !ancestorOpen }}`, because
Base UI suppresses a nested popup's backdrop structurally and a swap flow would otherwise open undimmed. The drawer
branch sets `--drawer-content-max-height: 92dvh` as a variable the primitive reads, not an overriding class. `Content`
sets no width; a dialog that wants one says so in its own `className` with `sm:max-w-*`, which is inert in the drawer's
range. `Footer` adds `flex-col-reverse` on the drawer so buttons stack in the same order in both shells. `Close` routes
through the shared context. `preventOutsideClose` lets a dirty form route every close through one confirmation.
`confirm-dialog` is the assembled two-answer question on top, reached for before composing a confirmation by hand.
Motion is the M8 sheet contract: `--ease-sheet`, 400 ms, the iOS curve.

`components/view-transition` delegates to React's `ViewTransition` when present and renders children through when it is
not, so jsdom suites never see an invalid element type.

Storefront components at `storefront/<name>`, ported one to one from `site/src/components/` in this repo, each keeping
the M8 and M9 markup contract and CSS: `nav-bar`, `tab-bar`, `sidebar`, `store-switch`, `theme-toggle`, `wordmark`,
`ribbon`, `shelf` (scroll-fade edges and hover arrows), `feature-card`, `news-card`, `app-row`, `pill`,
`section-header`, `text`, `icon`, `screenshots` (segmented iPhone and iPad control, lightbox), `permissions`,
`source-url-chip`, `footer`, `sheet` and `action-sheet` (on the responsive family), `settings-sheet`.

New storefront components: `source-card` (icon, name, app count, trust badge, health dot, flags), `trust-badge`,
`health-dot`, `available-from` (the carriers list on an app page with per-source install pills), `notice-gate` and
`notice-dialog`, `sensitive` (the blur wrapper with tap to reveal), `search-field`, `category-chip`, `filter-bar`,
`empty-state`, `report-link`.

### 8.3 Tokens

`styles/globals.css` is one file, in this order: `@import 'tailwindcss'`, `@import 'tw-animate-css'`,
`@import 'shadcn/tailwind.css'` (load-bearing: it declares the `data-*` custom variants the Base UI components use),
`@custom-variant dark (&:is(.dark *))`, `:root` with the tokens, `.dark` with the overrides, `@theme` with any raw
ramps, `@theme inline` bridging `--color-background: var(--background)` and friends plus the radius scale,
`@layer base`, and `@utility` blocks for the type scale.

The radius scale is declared, not derived. shadcn's `@theme inline` builds its radii by `calc()` from one `--radius`,
and the measured scale — 5, 9, 12, 17 and 24 px — has gaps of 4, 3, 5 and 7, which no single `calc()` chain produces.
The pill is not on it: `rounded-full` already means a fully rounded end, and a `--radius-pill` token beside it would be
a second name for the same thing. Each is written out, `--radius` holds the card radius of 17 px for components that
read it raw, and a test asserts no radius outside that scale appears in the stylesheet.

Dark mode is class-based, applied by next-themes with `attribute="class"`, and tokens are written as `:root` and `.dark`
pairs. The `light-dark()` function from M8 is not carried over, so shadcn's variables and ours are declared the same way
and contributors learn one pattern; `color-scheme` is still set on `:root` and `.dark` so form controls and scrollbars
follow. The token **values** are the M8 §3 measurements, converted to `oklch()` by culori and guarded by a test that
asserts every token round-trips to the 8-bit sRGB value it was measured as — all thirty-two do, losslessly (ADR 0033).
Notation is invisible to the parity gate, which compares rendered pixels, and the round-trip test is what makes that
safe to rely on rather than hope for. The two type scales (`t-*` utilities), radii, shadows, motion tokens and materials
are copied from `site/src/styles/global.css`. Breakpoints stay in pixels: 484, 640, 768, 1000, 1260, 1580, 1940.
Safe-area insets stay as in M8.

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

Four tokens are kept, because no shadcn slot means what they mean. `--tint` and `--on-tint` are the per-app colour that
arrives from a feed and is set inline per row — data, not theme, and never resolvable in `:root`. `--material` is the
nav-bar and tab-bar blur material, which shadcn has no concept of. `--footer` and `--ribbon` are an ordinary surface and
an ordinary text colour whose measured values match no remaining slot — `--card`, `--popover`, `--muted`, `--secondary`,
`--accent` and `--sidebar` are all spoken for — and merging them into a near neighbour would change pixels.

The key colour is AltStore's teal — `#0f7e82` light, `#6fb49f` dark — not iOS system blue. ADR 0031 carries the
provenance and the contrast measurements.

The pointer rule is ported and scoped narrowly
(`button:not(:disabled), [role='button']:not(:disabled) { cursor: pointer }`) and pinned by a test. `readableTint` is
tested against the seed's real tint colours. The app's own `styles/globals.css` opens with a bare `@layer` statement
pinning the cascade order before any `@import`.

**Token contrast** is enforced by a test, and this section's first draft asked for something the rest of it makes
impossible. "Every foreground on every ground passes AA in both schemes" cannot hold while the values stay the M8
measurements, because three of Apple's own colours do not reach 4.5:1 — iOS `secondaryLabel` scores 3.44 on white,
`systemRed` 3.57, and the key colour over the grouped-surface tint 4.34. Parity binds those values until the Astro site
retires, so the real contract is:

- Primary text, interactive foregrounds and every on-colour pair reach AA. Those values are ours to choose, and where
  one failed it was changed: white on the dark key colour scored 2.41, so `--primary-foreground` inverts to black in
  dark, at 8.71.
- The three measured Apple values are held to a 3:1 floor, enumerated one by one in the test with the reason each is
  there. Reaching AA on `secondaryLabel` needs alpha 0.75 against the measured 0.6, which would move every subtitle and
  caption on every screen.
- `prefers-contrast: more` must lift the secondary label to AA — 10.83 light, 13.08 dark — which is the accessible path
  a reader who needs it actually gets, and is asserted so the deviation cannot quietly become permanent.

### 8.4 Storybook

Storybook 10.6 with `@storybook/nextjs-vite`, hosted in `apps/web/.storybook/` because storefront components use
`next/link` and `next/image`, with addon-a11y, addon-docs, addon-themes (light and dark) and addon-vitest. Stories live
in `packages/ui/stories/**/*.stories.tsx`, not colocated, one per UI and storefront component with representative data,
and run as tests in CI. `build-storybook` is cached by Turborepo and its output is the visual-regression target for
Playwright. Storybook is the component gallery a contributor opens before building; there is no separate gallery route
in the app.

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
gutters of 16, 25 and 40 px), `rounded` (xs 5, sm 9, md 12, lg 17, xl 24, pill 1000 px), and `components` (pill,
get-pill, app-row, feature-card, news-card, ribbon, nav-bar, tab-bar, sidebar-row, sheet, action-sheet, source-card,
trust-badge, notice-dialog) as token references.

The frontmatter is generated, never hand-edited: `pnpm design:sync` runs `packages/ui/scripts/design-md.ts`, which reads
`globals.css` (canonical, §8.3) and rewrites the frontmatter block. A test asserts the committed frontmatter equals the
generated one, so tokens and document cannot disagree. Dark-scheme values live in the body's Colors table because the
spec has no theme modes.

**Body**, in the spec's recommended order plus our own headings, which the linter preserves:

| Section           | Holds                                                                                                                                                                                                                                                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Overview          | Two paragraphs: App Store on desktop, AltStore on phones, Luma's softness, one key colour, the STiX source as an example of a source brand inside the shelf                                                                                                                                                                |
| Colors            | Light and dark tables, `readableTint`, when the tint is allowed, increased-contrast and reduced-transparency variants                                                                                                                                                                                                      |
| Typography        | Both scales and when each applies, Dynamic Type, `text-wrap` rules, tabular numbers                                                                                                                                                                                                                                        |
| Layout            | Breakpoints, gutters, content max width, the 260 px sidebar, shelf geometry, safe areas                                                                                                                                                                                                                                    |
| Elevation & Depth | Shadows, materials and blur values, why dark mode has almost none                                                                                                                                                                                                                                                          |
| Shapes            | Radii, the 23 % icon radius, the 50 % source icon, the hero icon border                                                                                                                                                                                                                                                    |
| Motion            | Easings, durations, the press state, the sheet contract, reduced motion                                                                                                                                                                                                                                                    |
| Components        | Every component in §8.2: anatomy, the reference it was measured from, its story                                                                                                                                                                                                                                            |
| Copy and voice    | Sentence case; App Store vocabulary (Get, Add, Share, What's New, Information); nothing technical on screen: no bundle ids, file names, JSON, hashes or build numbers; how notices, trust levels and flags are worded                                                                                                      |
| Composition       | One job per screen; hero, then evidence, then action; when a shelf, a river or a grid; empty, loading and error states                                                                                                                                                                                                     |
| Anti-patterns     | A numbered list an agent can check itself against: cards inside cards, a second accent, arbitrary Tailwind values, Lucide or Radix, gradients or glass on every surface, a centred dialog on a phone, a sheet without the iOS curve, tinted text without `readableTint`, an image without `sizes`, an identifier on screen |
| Do's and Don'ts   | The short form of everything above                                                                                                                                                                                                                                                                                         |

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

**Notice dialog.** `NoticeGate` wraps source and app pages. When the entity has a flag or is `unverified` and the class
is not dismissed, it opens a `ResponsiveAlertDialog` on mount: title per class ("Unverified source", "Modified apps",
"Jailbreak tools", "Sensitive content"), two sentences explaining what the label means and that AltShelf does not host
files, a link to `/about`, a "Don't show this again" switch, Continue and Go back. Continue records nothing unless the
switch is on; Go back is `router.back()` or home. Crawlers see the page content; the dialog is client-only.

**Sensitive content.** Apps in a source flagged `nsfw` render icons, screenshots, cards and the hero artwork inside
`Sensitive`, which applies `filter: blur(24px)` with an overlay label and a tap to reveal for that element.
`html[data-nsfw="show"]` disables it globally.

**Settings sheet.** Today's rows plus: Sensitive content (Blur, Show), Notices (list of dismissed classes with Reset),
and About with the version and links. Desktop keeps the sidebar bottom block with the same controls.

**Reporting.** Every source and app page has a Report link opening the `report.yml` issue form with the URL and id
prefilled. `/about` states the policy, the trust levels, the flags, the takedown process and the contact address from
`SECURITY.md`.

## 10. Submissions

`/submit` is a react-hook-form with a zod schema: `url` (HTTPS, required), `handle` (GitHub username, optional),
`relationship` (`developer`, `community`, `found`), `notes` (500 characters, optional). shadcn `Field` components render
labels, descriptions and errors.

The server action `submitSource` in `actions/submit-source.ts`:

1. `checkRateLimit('submit', { request })`, five per hour per IP; BotID `checkBotId()`.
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
7. Return the pull request URL; the page shows it with the message that a maintainer reviews it.

Secrets: `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`, `GITHUB_APP_INSTALLATION_ID`, `CRON_SECRET`, `DATABASE_URL`,
validated at boot by `@t3-oss/env-nextjs` in `env.ts`.

## 11. Discovery and health

### 11.1 Crawler

`altshelf discover` in the CLI, run by `discover.yml` weekly and on demand:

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

`health.yml` runs `pnpm indexer:health` daily: sources with `consecutive_failures` covering seven days are listed in one
issue titled "Sources failing for 7 days", updated in place, with the last error, the last successful fetch, and a
suggested action (wait, block, remove). Recovery removes the row from the issue.

## 12. Security

- Fetching: HTTPS only; DNS resolved before connecting and private, loopback, link-local and metadata ranges refused;
  five redirects; 16 MB cap; 15 s timeout; a fixed User-Agent `AltShelf/<version> (+https://altshelf.app)`.
- The GitHub App has `contents: write` and `pull_requests: write` on the one repository and nothing else. The private
  key lives only in Vercel's environment.
- The cron route requires the bearer secret and is not linked anywhere.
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

AltShelf needs an icon, a wordmark and a header image. This is milestone 7's design pass, run the way M7 was: candidates
generated in code from a brand module in `packages/ui/src/brand/`, rasterised by a script, size-guarded by a test.
Requirements: a mark that reads at 28 px in the sidebar and 180 px as a touch icon; a shelf motif; works on the midnight
hero and on white; a wordmark font chosen and vendored as a subset. STiX Apps keeps its Obsidian icon and Chakra Petch
wordmark as the brand of one source.

## 15. Testing and QA

| Layer                | Tool                                                                       | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Parser               | vitest, corpus                                                             | every fixture parses; warnings snapshot; every rule in §4.1 has a unit test                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Registry             | vitest                                                                     | schema, uniqueness, slug rules, loader                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Database and indexer | vitest on PGlite                                                           | migrations apply; upsert is idempotent; unchanged content hash skips writes; dedupe inside a feed; canonical selection; backoff; tag list returned                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Components           | vitest, Testing Library, jsdom, axe; Storybook addon-vitest and addon-a11y | every storefront and UI component renders in both schemes without axe violations; every story passes; the responsive family renders the right shell per width; the store switch contract                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Conventions          | vitest under `apps/web/__tests__/conventions/` and `lint/__tests__/`       | one scrim constant across dialog, alert, drawer and sheet; token contrast AA in both schemes; the pointer rule scope; no `index.*` file in the tree; the four house lint rules against good and bad fixtures                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| App                  | Playwright, Chromium and WebKit                                            | 8 widths (320, 360, 375, 430, 768, 1024, 1280, 1920) × 2 schemes: no horizontal overflow on `/`, `/apps`, an app page, a source page, `/sources`, `/news`, `/submit`; sheets open and close; store switch hides and shows rows; blur reveals; notice dismiss persists; search returns and paginates; submit succeeds against a mocked GitHub; single-source mode renders                                                                                                                                                                                                                                                                                  |
| Visual regression    | Playwright `toHaveScreenshot` on the built Storybook and the pages above   | baselines committed under `apps/web/__e2e-tests-snapshots__/`; a change requires an updated baseline in the pull request                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Parity               | Playwright, one-off script in milestone 4                                  | screenshots of the Astro site and the React site at the 8 widths × 2 schemes for home, apps, an app page, versions sheet, add sheet, settings sheet; diff must be under 0.5 % of pixels per screen, and every difference must be explained in the milestone's pull request. Measured with the **key colour normalised on both sides**: the key colour changed deliberately in milestone 4 (§8.3) and appears on every gated screen, so the harness injects the new value into the Astro reference before screenshotting and prints the injected rule in the report. Nothing else may be injected — layout, type, spacing, radii and shadows stay compared |
| Performance          | Lighthouse CI, size-limit                                                  | §7.10 budgets on every preview                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Design system        | vitest, `design.md lint`                                                   | the committed `DESIGN.md` frontmatter and `tokens.dtcg.json` equal what `design:sync` generates from `globals.css`; lint passes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Security             | vitest                                                                     | the fetcher refuses private ranges, oversize bodies and redirect loops                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

The end-to-end job seeds a Postgres service container by running the indexer over the fixture corpus through a fixture
fetcher, so it exercises the real data path without the network.

## 16. Milestones

Each milestone gets its own plan document. Nothing listed anywhere in this spec is outside these eight.

| #   | Milestone                   | Delivers                                                                                                                                                                                                                                                                                                                                                                                                                                         | Acceptance                                                                                                                                                                                            |
| --- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Foundation                  | Repository, licence, root files, catalog, tooling, house lint plugin, hooks, CI, `tooling/*`, package skeletons with `exports`, `packages/ui` initialised from the preset on Base UI with Hugeicons, Storybook host, `apps/web` empty shell deployed to Vercel with previews, domain attached, Neon provisioned, GitHub App created, AGENTS.md files, `docs/patterns`, CONTRIBUTING.md, a `DESIGN.md` skeleton with the generator and lint wired | CI green; a preview URL renders a page with one shadcn button in Luma; barrel-ban test passes; a changeset-less change to `core` is rejected                                                          |
| 2   | Core and CLI                | `@altshelf/core` per §4 with the fixture corpus; `@altshelf/cli` with today's commands ported to TypeScript                                                                                                                                                                                                                                                                                                                                      | 100 % of fixtures parse with expected warnings; today's 194 tests' behaviours re-exist as vitest tests                                                                                                |
| 3   | Registry, database, indexer | Registry seeded with every source from the research table; Drizzle schema; indexer with cron; `pnpm indexer:run`; `pnpm registry:lint`; registry workflow                                                                                                                                                                                                                                                                                        | production database holds all seeded sources; a full index completes within the cron budget; the registry workflow comments on a test pull request                                                    |
| 4   | Storefront                  | `packages/ui` storefront components on Base UI and Luma with the tokens; responsive dialog family; `/sources/<slug>` and its app, versions and news pages; single-source mode; a story for every component; `DESIGN.md` complete, published with `brand.css`                                                                                                                                                                                     | parity screenshots pass per §15; WebKit and Chromium matrix green; single-source deploy of STiX renders identically to today's site                                                                   |
| 5   | Hub                         | Home, browse and search, canonical app pages with available-from, sources directory, news, notices, sensitive content, settings additions, about, Open Graph images, public API, sitemap, **localisation per §18: the `[locale]` segment with a hidden default prefix, the `en` catalogue, and formatting through `next-intl`**                                                                                                                  | Lighthouse budgets green on all four pages; search returns in under 300 ms p95 on production; every page passes axe; a non-default locale renders with its prefix and the default renders without one |
| 6   | Submissions and discovery   | Submit form and action, GitHub App flow, crawler, blocked-list sync, health issue                                                                                                                                                                                                                                                                                                                                                                | a submission from the preview opens a correctly formed pull request; a crawler run proposes only sources absent from the registry                                                                     |
| 7   | STiX and brand              | Content move, feed build, workflows, mirror, old repo banner and news; AltShelf icon, wordmark, header, touch icon, Open Graph mark                                                                                                                                                                                                                                                                                                              | old URLs serve current feeds; `altstore://` add of the new URL works on a device; the identity is applied everywhere the STiX brand was and recorded in `DESIGN.md`                                   |
| 8   | Launch                      | Docs complete, deploy-your-own README section, `/about`, announcement post as the first hub news item, Speed Insights reviewed for a week                                                                                                                                                                                                                                                                                                        | no open P1 issues; all workflows green for seven days                                                                                                                                                 |

Milestone 4 is the parity gate: the Astro site in `altsource` is not retired until it passes.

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

## 18. Localisation

Added on 2026-09-03. Delivered in milestone 5, which is the first milestone with enough pages for a translation to be
worth writing; the routing and the message plumbing land at its start so nothing has to be retrofitted.

### 18.1 The routing shape

`next-intl` with a **hidden default-locale prefix**: `en` is served at `/apps`, every other locale at `/de/apps`. The
App Router tree moves under `app/[locale]/`, and Next.js 16.3 exposes `params` as a promise the layout awaits, so the
locale is available to every server component without a context provider or a client hook.

- `localePrefix: 'as-needed'` in the routing config. The default locale never appears in a URL, so no existing link
  breaks and nothing needs redirecting.
- `proxy.ts` (the file Next.js 16 renamed middleware to) runs `next-intl`'s matcher, negotiating from `Accept-Language`
  and a `NEXT_LOCALE` cookie, and skips `/api`, `/feeds`, `/design.md`, `/brand.css` and static assets. Feeds and the
  public API are not localised: they are data, and a feed that changed shape by locale would be a different feed.
- `setRequestLocale` in each layout so pages stay statically renderable. A page that opts out of static rendering to
  read a locale has given up the thing that makes the catalogue affordable.

### 18.2 Messages

Catalogues live at `apps/web/messages/<locale>.json`, one file per locale, namespaced by route area — `hub`, `source`,
`app`, `submit`, `settings`, `notices`, `about`. `en` is the source of truth and the only one this project writes;
anything else arrives as a pull request from someone who speaks the language.

A missing key falls back to `en` and reports in development. A key present in `en` and missing everywhere else is not an
error — a partial translation is better than none, and refusing to ship one is how translations never land.

The `en` catalogue is the authority for the copy rules in `DESIGN.md`: sentence case, App Store vocabulary, and nothing
technical on screen. A translation that reintroduces a bundle identifier is a bug in the translation.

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
one.

### 18.5 What this changes elsewhere

- **Routing (§7.1):** every page path gains an optional locale segment. Canonical URLs and the sitemap emit one entry
  per locale with `hreflang`, and the unprefixed default is the canonical.
- **Open Graph (§7.7):** images are generated per locale, because a share card with untranslated chrome is worse than an
  untranslated page.
- **Testing (§15):** the Playwright matrix gains one non-default locale, to prove the prefix, the negotiation and the
  fallback. It does not gain a locale per language: the value is in the mechanism, not in the count.
- **Milestone 5** delivers it, alongside the hub pages that first need it. Milestone 4's storefront components take
  their strings as props and are locale-agnostic, so nothing there has to change when this lands.

## Appendix A: what moves from `altsource`

| Today                                                                                                                                                                                                                                                                               | Becomes                                                                                                 |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `src/lib/validate.mjs`, `kinds.mjs`, `permissions.mjs`, `urls.mjs`, `resolve.mjs`, `schema.mjs`, `content.mjs`, `load.mjs`                                                                                                                                                          | `packages/core`                                                                                         |
| `src/lib/ipa.mjs`, `plist.mjs`, `adp.mjs`, `adp-archive.mjs`, `github.mjs`, `http.mjs`, `images.mjs`, `png.mjs`, `assets.mjs`, `sync.mjs`, `release.mjs`, `upstream.mjs`, `links.mjs`, `state.mjs`, `status.mjs`, `build.mjs`, `altstore-api.mjs`, `src/cli/*`, `bin/altsource.mjs` | `packages/cli`                                                                                          |
| `src/lib/brand.mjs`, `scripts/make-brand-assets.mjs`, `brand/fonts`                                                                                                                                                                                                                 | `sources/stix/brand` (STiX identity) and the pattern for `packages/ui/src/brand`                        |
| `schema/*.json`                                                                                                                                                                                                                                                                     | `packages/core/schema` (kept for editor autocompletion of content files) and `packages/registry/schema` |
| `site/src/components/*.astro`                                                                                                                                                                                                                                                       | `packages/ui/src/storefront/*`                                                                          |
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
