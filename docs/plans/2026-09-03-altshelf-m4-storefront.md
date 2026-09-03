# AltShelf Milestone 4 — the storefront and its parity gate

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** deliver spec §16 milestone 4 — `@altshelf/ui`'s storefront on Base UI and Luma with the measured tokens, the
responsive dialog family, the `(single)` route group and `(hub)/sources/<slug>` trees, a story per component, and a
complete `DESIGN.md` published with `brand.css` — proven by parity screenshots against the Astro site.

**Architecture:** four layers, each testable without the one above it. The token layer is one stylesheet whose values
are the M8 measurements and whose **names are shadcn's**, so registry components work unmodified. The primitive layer is
shadcn `base-luma`, which is Base UI underneath — it owns behaviour, focus and ARIA and nothing else. The storefront
layer composes primitives and applies the ported component classes, so the primitive decides how a sheet behaves and the
stylesheet decides what it looks like. The route layer depends only on `data/repository`, which has two implementations
— `db` for the hub and `feed` for single-source mode — so a page never knows which one it is rendering under. Data flows
one way: tokens → primitives → storefront → routes, and no arrow points back.

**Tech Stack:** shadcn CLI 4.20 (`style: base-luma`, preset `b1tfN9rG6`), `@base-ui/react` 1.7, Tailwind CSS 4,
Hugeicons, next-themes, React 19 with the compiler, Next.js with `cacheComponents`, Storybook 10.6 with
`@storybook/nextjs-vite`, vitest + Testing Library + jsdom + axe, Playwright on Chromium and WebKit.

**Spec:** `docs/specs/2026-09-02-altshelf-design.md`. §8 is the UI package contract, §7 the web app, §15 the parity
gate, §18 the localisation rules milestone 5 will need. Read the section a task cites before starting it.

**Port source and parity reference:** the Astro site in the `altsource` checkout — 21 components in
`site/src/components/*.astro` (534 lines total) over a 452-line `site/src/styles/global.css`. **Its path is
machine-local and must never enter a commit**: every task and script reads it from `$ALTSOURCE_DIR`.

**Patterns:** `docs/patterns/components.md`, `design-system.md`, `storefront-parity.md`, `localisation.md`, `data.md`,
`code-style.md`. §4 and §5 of `code-style.md` are lint errors and `lint/altshelf-style.mjs` cites them by number.

---

## Decisions taken before this plan

All six were put to the maintainer on 2026-09-03. Tasks depend on them, so they are recorded here rather than left in a
conversation.

1. **Strict parity on the six gated screens; design freedom on the new surfaces.** Home, the apps list, an app page and
   the versions, add and settings sheets must match the Astro site to under half a per cent of pixels. Everything with
   no baseline — the sources directory, `/sources/<slug>`, source cards, trust badges, health dots, available-from, the
   filter bar, empty states — is designed fresh to App Store standards.
2. **Primitives own behaviour; the ported stylesheet owns pixels.** A ported component is _rebuilt on the primitive_,
   not transcribed from Astro markup. Base UI supplies focus management, ARIA and the shell; the measured CSS supplies
   the geometry. Parity is measured on rendered pixels, never on the DOM, so the two do not conflict.
3. **Six primitives beyond spec §8.2 are adopted:** `sidebar`, `item`, `empty`, `input-group`, `button-group` and
   `toggle`, plus `spinner` and `direction`. Each replaces markup this milestone would otherwise hand-write. Verified
   Radix-free and vaul-free under `base-luma`.
4. **The key colour is AltStore's teal, and parity normalises it.** `#0f7e82` light, `#6fb49f` dark, replacing
   `#007aff`/`#0a84ff`. Because the key colour appears on every gated screen, the parity harness injects it into the
   Astro reference before screenshotting, so layout, type, spacing and geometry are still compared rigorously and only
   the deliberate brand change is normalised out.
5. **shadcn's token names are the only vocabulary.** The iOS semantic set maps onto `--background`, `--foreground`,
   `--muted-foreground`, `--card`, `--muted`, `--secondary`, `--border`, `--sidebar`, `--primary` and `--destructive`,
   so registry components work unmodified instead of being overridden. Four of the Astro tokens dissolve into Tailwind
   opacity modifiers because they were always the same base colour at a different alpha. Three concepts shadcn does not
   model are kept and justified in Task 2.
6. **Colours are stored in OKLCH.** §8.3 originally forbade the conversion out of caution about the parity gate. That
   caution was unfounded and checkably so: the gate compares rendered pixels, not stylesheet text, and all thirty-two
   measured colours round-trip to their exact 8-bit sRGB values through culori, losslessly, even at three decimal
   places. Task 2 converts them and adds the round-trip test that keeps it true. ADR 0033.
7. **`sidebar` is adopted without its cookie.** shadcn's `SidebarProvider` persists open state to a `sidebar_state`
   cookie, and the registry's RSC example reads it in the layout. Spec §7.2 requires that no page read cookies or
   headers, because a cookie read makes every page dynamic and defeats the static shell. State goes through
   `use-preference` and localStorage, as §7.3 does for every other preference.

## Global Constraints

Every task's requirements implicitly include this section. Values are copied verbatim from the spec, `CLAUDE.md` and the
pattern files.

1. **No `index.*` file anywhere, and no barrel.** Each package lists modules in its `exports` map and consumers
   deep-import. `packages/ui` exports `./styles/globals.css`, `./postcss.config`, `./lib/*`, `./components/*`,
   `./hooks/*` — this milestone adds `./storefront/*`.
2. **No `lucide-react`.** It arrives as a dependency of the `base-luma` style itself, so every component installed from
   the registry must have its lucide imports swapped for `Icon` from `@altshelf/ui/components/icon` with a Hugeicons
   icon. `lucide-react` never enters a manifest. The `no-lucide` lint rule fails on any import.
3. **No Radix and no `vaul`.** Base UI only, including phone sheets. The `no-radix` rule covers re-exports and dynamic
   imports too.
4. **Dependency versions live in the catalog** in `pnpm-workspace.yaml` and nowhere else. A manifest says `catalog:`.
5. **A workspace declares only what it imports.** A declared dependency with no consumer fails knip.
6. **Tests are not colocated.** `packages/ui/__tests__/` mirrors `packages/ui/src/`; stories live in
   `packages/ui/stories/`; end-to-end tests live in `apps/web/__e2e-tests__/`; conventions tests in
   `apps/web/__tests__/conventions/`.
7. **vitest only**, from the `tooling/vitest` presets. `vi.*` for mocks; HTTP is mocked with MSW, never by replacing
   `fetch`.
8. **Conventional Commits**, subject at most 100 characters, scope from `web`, `ui`, `core`, `db`, `indexer`,
   `registry`, `cli`, `stix`, `docs`, `ci`, `lint`. There is no `spec` scope — a spec edit is `docs`.
9. **No changeset is required by this milestone.** It touches neither `@altshelf/core` nor `@altshelf/cli`. Do not add
   one; the CI gate exempts pull requests that change neither.
10. **`packages/ui/src/styles/globals.css` is the only definition of a design token.** `DESIGN.md`'s frontmatter and
    `packages/ui/tokens.dtcg.json` are generated from it by `pnpm design:sync` and are never hand-edited.
11. **Nothing technical appears on screen:** no bundle identifiers, file names, JSON, hashes or build numbers.
12. **No absolute local path, home directory or machine name ever enters a commit.** The Astro checkout is reached
    through `$ALTSOURCE_DIR` with no default.
13. **Nothing is deferred silently.** Anything left undone is recorded against a milestone in "Deferred out of this
    milestone".
14. **React 19:** `ref` is a regular prop — no `forwardRef` — and the React Compiler is on, so no hand-written `useMemo`
    or `useCallback`.
15. **Compose classes with `cn`, never a template literal.** Every part of every component carries `data-slot`.
16. **No arbitrary Tailwind values.** A value needed often enough to type belongs in `globals.css` as a token.
17. **Components arrive through the CLI**, never by hand: `pnpm ui:add <name>`. Intentional divergence from the registry
    is recorded in `docs/ui-drift/<component>.md` and indexed in `docs/ui-drift/README.md`.
18. **Accessibility is binding:** skip link, visible focus, ARIA tabs and dialogs, `readableTint`, reduced motion,
    `aria-live` for filter and search counts, increased-contrast and reduced-transparency media queries. axe runs in
    component tests and in Playwright.

## The token mapping

Task 2 implements this table. It is stated once here because every later task references token names. The values below
are the sRGB colours as measured; Task 2 writes them as `oklch()` per ADR 0033, and the round-trip test holds this table
as its expected values.

| Astro token          | Becomes                       | Light value                | Dark value                                     |
| -------------------- | ----------------------------- | -------------------------- | ---------------------------------------------- |
| `--page`             | `--background`                | `#ffffff`                  | `#000000`, `#1f1f1f` from 1000px               |
| `--label`            | `--foreground`                | `#000000`                  | `#ffffff`                                      |
| `--label-2`          | `--muted-foreground`          | `rgba(60, 60, 67, 0.6)`    | `rgba(235, 235, 245, 0.6)`                     |
| `--label-3`          | `--muted-foreground/50`       | derived, 0.6 × 0.5 = 0.3   | derived                                        |
| `--label-4`          | `--muted-foreground/30`       | derived, 0.6 × 0.3 = 0.18  | derived                                        |
| `--surface`          | `--card`                      | `rgba(0, 0, 0, 0.05)`      | `#1c1c1e`, `rgba(255,255,255,.05)` from 1000px |
| `--surface-2`        | `--muted`                     | `#f2f2f7`                  | `#2c2c2e`                                      |
| `--fill`             | `--secondary`                 | `rgba(120, 120, 128, 0.2)` | `rgba(120, 120, 128, 0.36)`                    |
| `--fill-2`           | `--secondary/80`              | derived, 0.2 × 0.8 = 0.16  | derived                                        |
| `--separator`        | `--border`                    | `rgba(60, 60, 67, 0.29)`   | `rgba(84, 84, 88, 0.6)`                        |
| `--label-divider`    | `--input`, `--sidebar-border` | `rgba(0, 0, 0, 0.15)`      | `rgba(255, 255, 255, 0.1)`                     |
| `--sidebar`          | `--sidebar`                   | `rgba(60, 60, 67, 0.03)`   | `rgba(235, 235, 245, 0.03)`                    |
| `--sidebar-selected` | `--sidebar-accent`            | `rgba(31, 31, 31, 0.07)`   | `rgba(255, 255, 255, 0.08)`                    |
| `--key`              | `--primary`                   | `#0f7e82`                  | `#6fb49f`                                      |
| `--red`              | `--destructive`               | `#ff383c`                  | `#ff4245`                                      |
| `--footer`           | `--footer`                    | `#f2f2f2`                  | `#323232`                                      |
| `--ribbon-value`     | `--ribbon`                    | `#48484a`                  | `#c7c7cc`                                      |

Two more dissolve on inspection. `--label-divider` appears in exactly two places — the border of the desktop search
field and the sidebar's right edge — which is what `--input` and `--sidebar-border` already mean, so it becomes both.
`--key` becomes `--ring` as well as `--primary`, because `*:focus-visible { outline: 2px solid var(--key) }` means the
focus ring was already the key colour.

**The two kept exceptions**, each a concept shadcn does not model:

- `--tint` and `--on-tint` — the per-app colour that arrives from a feed and is set inline per row. It is data, not a
  theme token, and can never resolve in `:root`.
- `--material` — the nav-bar and tab-bar blur material, `rgb(249 249 249 / 0.78)` light and `rgb(29 29 31 / 0.72)` dark,
  applied with `backdrop-filter`. shadcn has no material concept.

`--footer` and `--ribbon` are additions too, but of a duller kind: an ordinary surface and an ordinary text colour whose
measured values match no remaining slot, because `--card`, `--popover`, `--muted`, `--secondary`, `--accent` and
`--sidebar` are all spoken for. Merging either into a near neighbour would change pixels and fail parity.

**Not colours, and also kept:** the `t-*` type utilities and their `--fs-*` / `--lh-*` properties. The iOS Dynamic Type
scale with `font: -apple-system-body` has no expression in shadcn's `text-sm` / `text-base` scale, and §8.3 mandates it.

## File structure

```
packages/ui/
  components.json                       preset code recorded (Task 1)
  .shadcn-baseline.json                 refreshed whenever a component is added (Task 4)
  src/styles/globals.css                the only token definition (Tasks 2, 3)
  src/lib/overlay.ts                    OVERLAY_CLASSNAME, one scrim (Task 5)
  src/components/<31 primitives>.tsx    from the registry, lucide stripped (Task 4)
  src/components/responsive-dialog.tsx  one tree, two shells (Task 7)
  src/components/responsive-alert-dialog.tsx
  src/components/confirm-dialog.tsx     the assembled two-answer question (Task 7)
  src/components/view-transition.tsx    delegates to React's, renders through without (Task 8)
  src/components/sidebar.tsx            adopted, cookie removed (Task 9)
  src/hooks/use-mobile.ts               three non-overlapping ranges (Task 6)
  src/hooks/use-preference.ts           localStorage-backed (Task 6)
  src/hooks/{use-prefers-reduced-motion,use-scroll-collapse,use-store,use-tab-bar-hide,use-copy,use-share}.ts
  src/storefront/<34 components>.tsx    Tasks 11-27
  stories/**/*.stories.tsx              one per component (Task 28)
  scripts/design-md.ts                  extended to write brand.css and the DTCG file (Task 41)
  __tests__/**                          mirrors src/
apps/web/
  app/layout.tsx                        root shell, inline preference script (Task 33)
  app/(single)/**                       home, apps, app, versions, news (Task 34)
  app/(hub)/sources/[slug]/**           storefront, apps, app, versions, news (Task 35)
  proxy.ts                              single-source rewrites (Task 36)
  data/repository.ts                    the interface both modes satisfy (Task 30)
  data/db/**                            reads @altshelf/db under 'use cache' (Task 31)
  data/single/**                        fetches and parses one feed (Task 32)
  modules/**                            feature code, per §7.1
  scripts/parity.ts                     the one-off harness (Task 39)
  __tests__/conventions/**              one-scrim, token contrast, pointer rule (Tasks 2, 5)
  __e2e-tests__/**                      8 widths x 2 schemes (Task 37)
docs/
  adr/0031-the-key-colour-is-altstore-teal.md            (Task 1)
  adr/0032-the-sidebar-is-adopted-without-its-cookie.md  (Task 1)
  ui-drift/{sidebar,item,dialog,drawer}.md               (Tasks 4, 9)
DESIGN.md                               frontmatter generated, body written (Tasks 41, 42)
```

## Interfaces between tasks

Each task's implementer sees only their own task. These are the names later tasks rely on.

```ts
// Task 5 — packages/ui/src/lib/overlay.ts
export const OVERLAY_CLASSNAME: string

// Task 6 — packages/ui/src/hooks/use-mobile.ts
export function useIsMobile(): boolean          // (max-width: 639.98px)
export function useIsTablet(): boolean          // 640px to 1023.98px
export function useIsBelowDesktop(): boolean    // (max-width: 1023.98px)

// Task 6 — packages/ui/src/hooks/use-preference.ts
export function usePreference<T extends string>(key: string, fallback: T): [T, (value: T) => void]

// Task 7 — packages/ui/src/components/responsive-dialog.tsx
export function ResponsiveDialog(props: { open?: boolean; onOpenChange?: (open: boolean) => void;
  preventOutsideClose?: boolean; children: React.ReactNode }): React.ReactNode
export function ResponsiveDialogTrigger(props: React.ComponentProps<'button'>): React.ReactNode
export function ResponsiveDialogContent(props: { className?: string; children: React.ReactNode }): React.ReactNode
export function ResponsiveDialogHeader / Title / Description / Body / Footer / Close
export function useDialogContext(): { close: () => void; isDrawer: boolean }

// Task 30 — apps/web/data/repository.ts
export type CatalogRepository = {
  source(slug: string): Promise<Source | null>
  sources(): Promise<Source[]>
  appsOfSource(slug: string): Promise<App[]>
  app(slug: string, bundleId: string): Promise<AppDetail | null>
  versions(slug: string, bundleId: string): Promise<Version[]>
  news(slug: string): Promise<NewsItem[]>
}
export function repository(): CatalogRepository   // picks db or feed from ALTSHELF_MODE
```

---

# Part A — tokens and primitives

Lands as one pull request: `feat(ui): milestone 4 part 1 — tokens, primitives and the responsive dialog family`. Nothing
in this part renders a page; it is finished when Storybook shows every primitive in both schemes.

### Task 1: the preset, five spec amendments and two ADRs

The preset must be applied _before_ the token port, because the port overwrites its colour values and would otherwise be
clobbered by it. The spec edits land in the same commit as the change they describe, so the spec is never briefly wrong.

**Files:**

- Modify: `packages/ui/components.json`, `apps/web/components.json` (written by the CLI)
- Modify: `packages/ui/src/styles/globals.css` (written by the CLI, rewritten in Task 2)
- Modify: `docs/specs/2026-09-02-altshelf-design.md` — §0's decisions table, §8.1, §8.2, §8.3, §8.5, §15
- Create: `docs/adr/0031-the-key-colour-is-altstore-teal.md`
- Create: `docs/adr/0032-the-sidebar-is-adopted-without-its-cookie.md`
- Create: `docs/adr/0033-colours-are-stored-in-oklch.md`

**Interfaces:**

- Produces: `components.json` with `style: base-luma`, `menuColor: default-translucent`, `baseColor: zinc`, and a
  `registries` object. Task 4 installs through it.

- [ ] **Step 1: apply the preset, theme only**

```bash
pnpm dlx shadcn@latest apply b1tfN9rG6 --only theme -y -c apps/web
```

`--only theme` is load-bearing. The preset carries `font: inter`, and applying it would replace the system stack, break
the `--u` Dynamic Type unit that every type size is built from, and cost LCP. Verify no font arrived:

```bash
git diff -- packages/ui/src/styles/globals.css | grep -iE '^\+.*(inter|--font-sans)' && echo "FONT LEAKED - revert" || echo ok
```

- [ ] **Step 2: record the preset code**

Add `"preset": "b1tfN9rG6"` to both `components.json` files, and populate the `registries` object as §8.1 requires:

```jsonc
"registries": {}
```

Left empty deliberately: §8.1 names `@ogimagecn` for Open Graph images, that is milestone 5's work, and the URL in the
spec 404s. Recorded in "Deferred out of this milestone".

- [ ] **Step 3: amend the spec**

Four rows are added to §0's decisions table — the key colour, token names, sidebar state and colour notation — and five
sections change:

| Section | Was                                                                                                                | Becomes                                                                                                                                                                                                                                                                                       |
| ------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| §8.1    | "base colour neutral, radius large, fonts system"                                                                  | "base colour zinc, radius default, fonts system, translucent menus; preset code `b1tfN9rG6`"                                                                                                                                                                                                  |
| §8.2    | the 25-component list                                                                                              | plus `sidebar`, `item`, `empty`, `input-group`, `button-group`, `toggle`, `spinner`, `direction`, and the note that `carousel` is deliberately not used for `shelf`                                                                                                                           |
| §8.3    | "the token values are the M8 §3 measurements verbatim, in the units they were measured in, not converted to oklch" | the values are converted to `oklch()` by culori and guarded by a round-trip test (ADR 0033); the token **names** are shadcn's and the iOS names are retired; five concepts shadcn does not model are kept — `--tint`, `--on-tint`, `--material`, `--label-divider`, `--footer` and `--ribbon` |
| §8.5    | "the AltShelf key colour"                                                                                          | "the AltShelf key colour, AltStore teal `#0f7e82` light and `#6fb49f` dark"                                                                                                                                                                                                                   |
| §15     | the Parity row                                                                                                     | plus "measured with the key colour normalised on both sides, because the key colour changed deliberately in this milestone"                                                                                                                                                                   |

- [ ] **Step 4: write ADR 0031**

Records the key colour with its evidence: AltStore's asset catalog gives `GradientTop` light `#6fb49f` (display-p3 r111
g180 b159) and `GradientBottom` light `#018084`; the website rounds the teal to `#0f7e82` and uses
`linear-gradient(315deg, #025267, #0f7e82 50%)`. Contrast: `#0f7e82` on white is 4.85, full AA, where the outgoing
`#007aff` reached only 4.02 — AA-large. `#6fb49f` on `#000000` is 8.71 and on `#1f1f1f` is 6.83, both AA. Record that
`#6fb49f` is written as the sRGB approximation of a display-p3 value because §8.3 requires measured values verbatim and
the parity harness compares sRGB screenshots. Record that `#ec008c` was **not** taken: it is AltStore Clip's colour, a
different product.

- [ ] **Step 5: write ADR 0032**

Records the sidebar decision: shadcn's `SidebarProvider` writes a `sidebar_state` cookie and the registry's RSC example
reads it in the layout, which would make every page dynamic and defeat §7.2's static shell. State goes through
`use-preference` instead. Note that the cookie _write_ alone is harmless — it is the server-side _read_ that is fatal —
and that the write is removed anyway so no one reinstates the read.

- [ ] **Step 6: write ADR 0033**

Records the OKLCH decision and, more importantly, why the original caution was wrong: the gate compares rendered pixels,
so notation is invisible to it. Carries the measured evidence — 32/32 tokens round-trip exactly at three, four and five
decimals — and the two findings that fell out of measuring: the iOS greys sit at hue 286, which is zinc's hue and
independently justifies §8.1's `baseColor`, and OKLCH makes the dark key colour's true display-p3 origin expressible but
it is deliberately not used, because a wide-gamut value would paint more saturated on a P3 display and fail the
round-trip test.

- [ ] **Step 7: verify and commit**

```bash
pnpm check
git add -A && git commit -m "feat(ui): apply the luma preset and record the milestone 4 decisions"
```

### Task 2: the token port

The single highest-leverage task in the milestone. Every parity screen depends on it, and five hazards are named here
because each one silently breaks a whole class of screens.

**Files:**

- Modify: `packages/ui/src/styles/globals.css` — currently the stock neutral scaffold, becomes the measured set
- Create: `apps/web/__tests__/conventions/token-contrast.test.ts`
- Create: `apps/web/__tests__/conventions/pointer-rule.test.ts`
- Create: `packages/ui/__tests__/styles/oklch-round-trip.test.ts`
- Test: `packages/ui/__tests__/styles/globals.test.ts`

**Interfaces:**

- Produces: every token name in "The token mapping". Tasks 10-27 use them through Tailwind utilities (`bg-background`,
  `text-muted-foreground`, `border-border`, `text-primary`).

- [ ] **Step 1: write the failing contrast test**

§8.3 requires every foreground on every ground to pass AA in both schemes. The test parses `globals.css` rather than
rendering, so it fails fast and names the pair.

```ts
// apps/web/__tests__/conventions/token-contrast.test.ts
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrast, tokensOf } from './helpers/css'

const css = readFileSync(new URL('../../../../packages/ui/src/styles/globals.css', import.meta.url), 'utf8')

const PAIRS = [
  ['--foreground', '--background'],
  ['--muted-foreground', '--background'],
  ['--muted-foreground', '--card'],
  ['--primary', '--background'],
  ['--destructive', '--background'],
  ['--sidebar-foreground', '--sidebar']
] as const

describe('token contrast', () => {
  for (const scheme of ['light', 'dark'] as const) {
    for (const [fg, bg] of PAIRS) {
      it(`${fg} on ${bg} passes AA in ${scheme}`, () => {
        const tokens = tokensOf(css, scheme)
        expect(contrast(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(4.5)
      })
    }
  }
})
```

- [ ] **Step 2: run it to verify it fails**

```bash
pnpm --filter @altshelf/web test -- token-contrast
```

Expected: FAIL — `tokensOf` and `contrast` do not exist, and the stock scaffold has no `--sidebar-foreground` measured
value.

- [ ] **Step 3: write the helper**

`apps/web/__tests__/conventions/helpers/css.ts` exports `tokensOf(css, scheme)`, which reads the `:root` block for light
and the `.dark` block for dark and returns a record, and `contrast(a, b)`, WCAG relative luminance with alpha composited
over the ground. Alpha matters: most measured labels are `rgba(60, 60, 67, 0.6)`, so a naive parser scores them wrong.

- [ ] **Step 4: rewrite `globals.css`**

The order §8.3 fixes, and nothing may be inserted between: `@import 'tailwindcss'`, `@import 'tw-animate-css'`,
`@import 'shadcn/tailwind.css'` (load-bearing — it declares the `data-*` custom variants the Base UI components use),
`@custom-variant dark`, `:root`, `.dark`, `@theme`, `@theme inline`, `@layer base`, `@utility`.

Port from `$ALTSOURCE_DIR/site/src/styles/global.css` with the names from "The token mapping". **The five hazards:**

1. **`light-dark()` must go.** The Astro sheet uses it for nearly every colour. §8.3 drops it for `:root` / `.dark`
   pairs so shadcn's variables and ours are declared one way. Each pair must resolve to the identical value the function
   produced, or dark mode drifts everywhere at once.
2. **The dark variant changes selector.** Astro has `@custom-variant dark (&:where(.dark, .dark *))`; the spec and
   shadcn have `(&:is(.dark *))`. `:where` contributes zero specificity and `:is` contributes `0,1,0`, so a rule that
   wins today can lose after the port. Follow the spec and let the parity run be the check.
3. **`--u` is `calc(1rem / 16)` at base**, and `calc(1rem / 17)` only inside
   `@supports (font: -apple-system-body) and (-webkit-touch-callout: none)`, which also sets
   `html { font: -apple-system-body }`. Getting the base wrong rescales every font size on every screen.
4. **`@media (min-width: 1000px)` redefines `--background` and `--card`.** Dark mode is `#000000` on phones and
   `#1f1f1f` from 1000px. Miss it and every desktop dark screen fails parity simultaneously.
5. **`.sheet-wide` is `min(691px, 80vw)`** and arbitrary Tailwind values are banned. It becomes a `--sheet-wide` token
   plus a `sheet-wide` `@utility`, never `sm:max-w-[691px]`.

Also port verbatim: breakpoints 484 / 640 / 768 / 1000 / 1260 / 1580 / 1940 in pixels (Tailwind cannot order mixed
rem/px breakpoints and its defaults are rem); radii 5 / 9 / 12 / 17 / 24 px and pill 1000 px, bridged in `@theme inline`
by `calc()` from one `--radius`; `--shadow-sm`, `--shadow-md`; `--ease-standard`, `--ease-sheet`; `--material`;
safe-area insets; the `prefers-contrast: more` override.

- [ ] **Step 5: convert every colour to OKLCH and pin the conversion**

Per ADR 0033. Convert with culori — §0's "nothing hand-rolled" rule names it for colour spaces, and a transcribed OKLab
matrix is exactly what that rule exists to prevent. Four decimals for lightness, five for chroma, two for hue: one step
past the precision already proved lossless.

Write the round-trip test first, holding "The token mapping" table's sRGB values as the expected results:

```ts
// packages/ui/__tests__/styles/oklch-round-trip.test.ts
import { converter, parse } from 'culori'
import { describe, expect, it } from 'vitest'
import { tokensOf } from '../helpers/css'

const toRgb = converter('rgb')
const q = (x: number) => Math.round(Math.min(1, Math.max(0, x)) * 255)

// as measured from $ALTSOURCE_DIR/site/src/styles/global.css — this table is the record
const MEASURED = {
  light: {
    '--background': '#ffffff',
    '--foreground': '#000000',
    '--muted-foreground': 'rgba(60, 60, 67, 0.6)',
    '--border': 'rgba(60, 60, 67, 0.29)',
    '--secondary': 'rgba(120, 120, 128, 0.2)',
    '--primary': '#0f7e82',
    '--destructive': '#ff383c'
    // ...every token in the mapping table
  },
  dark: {/* ...the dark column */}
} as const

describe.each(['light', 'dark'] as const)('%s tokens round-trip', (scheme) => {
  const declared = tokensOf(css, scheme)
  for (const [token, measured] of Object.entries(MEASURED[scheme])) {
    it(`${token} is the same colour it was measured as`, () => {
      const want = parse(measured)!
      const got = toRgb(parse(declared[token])!)
      expect([q(got.r), q(got.g), q(got.b)]).toEqual([q(want.r), q(want.g), q(want.b)])
      expect(got.alpha ?? 1).toBeCloseTo(want.alpha ?? 1, 5)
    })
  }
})

it('every colour token is written in oklch', () => {
  for (const [token, value] of Object.entries(tokensOf(css, 'light'))) {
    if (token.startsWith('--shadow') || token.startsWith('--ease')) continue
    expect(value, `${token} is not oklch`).toMatch(/^oklch\(/)
  }
})
```

The second assertion is what stops a hex value being added by hand later and quietly escaping the round-trip check.

- [ ] **Step 6: run both to verify they pass** — 64 round-trip assertions plus the notation guard.

- [ ] **Step 7: run the contrast test**

```bash
pnpm --filter @altshelf/web test -- token-contrast
```

Expected: PASS, 12 assertions.

- [ ] **Step 8: write and pass the pointer-rule test**

§8.3 scopes the pointer rule narrowly. Assert the stylesheet contains exactly
`button:not(:disabled), [role='button']:not(:disabled) { cursor: pointer }` and that no bare `cursor: pointer` on `a` or
`*` exists.

- [ ] **Step 9: commit**

```bash
pnpm check && pnpm --filter @altshelf/ui test
git add -A && git commit -m "feat(ui): port the measured tokens onto shadcn names in oklch"
```

### Task 3: the type scale

**Files:**

- Modify: `packages/ui/src/styles/globals.css` — the `@utility` blocks
- Test: `packages/ui/__tests__/styles/type-scale.test.ts`

- [ ] **Step 1: write the failing test**

Twenty-two utilities exist, each pointing at the right pair of properties, and the desktop overrides fire at 1000px.

```ts
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../../src/styles/globals.css', import.meta.url), 'utf8')

const UTILITIES = [
  't-large-title',
  't-large-title-em',
  't-header',
  't-title-1',
  't-title-1-em',
  't-title-2',
  't-title-2-em',
  't-title-3',
  't-title-3-em',
  't-headline',
  't-body',
  't-body-em',
  't-body-tall',
  't-callout',
  't-callout-em',
  't-subhead',
  't-subhead-em',
  't-footnote',
  't-footnote-em',
  't-caption',
  't-caption-em'
]

describe('type scale', () => {
  for (const u of UTILITIES) {
    it(`@utility ${u} is declared`, () => {
      expect(css).toContain(`@utility ${u} {`)
    })
  }

  it('every size is built from --u, never a raw px', () => {
    const block = css.slice(css.indexOf('--fs-large-title'), css.indexOf('@supports'))
    expect(block).not.toMatch(/--fs-[a-z0-9-]+:\s*\d+px/)
  })

  it('the desktop scale overrides at 1000px', () => {
    expect(css).toMatch(/@media \(min-width: 1000px\)[\s\S]*--fs-large-title: calc\(26 \* var\(--u\)\)/)
  })
})
```

- [ ] **Step 2: run to verify it fails** — `pnpm --filter @altshelf/ui test -- type-scale`. Expected: FAIL, 21 missing
      utilities.

- [ ] **Step 3: port the two scales.** Phone sizes from iOS Dynamic Type, desktop sizes from apps.apple.com at 1000px,
      both from the Astro sheet verbatim. `--fw-headline`, `--fw-footnote-em` and `--fw-caption-em` change between the
      two scales and must be properties, not literals, because the desktop scale sets headline to 700 where the phone
      scale sets 600.

- [ ] **Step 4: run to verify it passes.** Expected: PASS, 23 assertions.

- [ ] **Step 5: commit** — `feat(ui): port the two type scales as t-* utilities`

### Task 4: the thirty-one primitives

**Files:**

- Create: `packages/ui/src/components/*.tsx` — 31 files from the registry
- Modify: `packages/ui/.shadcn-baseline.json`
- Create: `docs/ui-drift/README.md` entries
- Test: `packages/ui/__tests__/components/no-lucide.test.ts`

**Interfaces:**

- Produces:
  `@altshelf/ui/components/{button,dialog,alert-dialog,drawer,sheet,popover,tooltip,tabs,toggle,toggle-group,switch,checkbox,radio-group,select,input,textarea,field,label,badge,skeleton,scroll-area,separator,command,avatar,collapsible,sonner,sidebar,item,empty,input-group,button-group,spinner,direction}`

- [ ] **Step 1: write the failing lucide test**

The `base-luma` style declares `lucide-react` as a dependency, so this is the guard that it never survives an install.

```ts
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const dir = new URL('../../src/components/', import.meta.url)

describe('no lucide in installed components', () => {
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.tsx'))) {
    it(`${file} imports no lucide icon`, () => {
      expect(readFileSync(new URL(file, dir), 'utf8')).not.toMatch(/from ['"]lucide-react['"]/)
    })
  }
})

it('lucide-react is in no manifest', () => {
  const pkg = readFileSync(new URL('../../package.json', import.meta.url), 'utf8')
  expect(pkg).not.toContain('lucide-react')
})
```

- [ ] **Step 2: dry-run the install to see what arrives**

```bash
pnpm ui:add dialog alert-dialog drawer sheet popover tooltip tabs toggle toggle-group switch checkbox \
  radio-group select input textarea field label badge skeleton scroll-area separator command avatar \
  collapsible sonner sidebar item empty input-group button-group spinner direction --dry-run -y
```

Read the file list before applying. `button` is already present from milestone 1 — `--dry-run` reports it as an
overwrite; take the registry version and re-apply the milestone-1 drift afterwards if `docs/ui-drift/button.md` records
any.

- [ ] **Step 3: install for real, then strip lucide**

Run the same command without `--dry-run`. Then in every installed file, replace each lucide import with `Icon` from
`@altshelf/ui/components/icon` and a Hugeicons icon: `Check` → `Tick02Icon`, `ChevronDown` → `ArrowDown01Icon`,
`ChevronRight` → `ArrowRight01Icon`, `X` → `Cancel01Icon`, `Circle` → `CircleIcon`, `Search` → `Search01Icon`,
`PanelLeft` → `SidebarLeft01Icon`, `GripVertical` → `DragDropVerticalIcon`, `Loader2` → `Loading03Icon`. Record each
substitution in `docs/ui-drift/<component>.md` with file, line and reason.

- [ ] **Step 4: run the lucide test** — expected: PASS, 32 assertions.

- [ ] **Step 5: refresh the baseline**

```bash
pnpm --filter @altshelf/ui ui:baseline
```

The script strips `resolvedPaths` because it holds absolute local paths and the repository is destined to be public —
constraint 12. Verify: `grep -c resolvedPaths packages/ui/.shadcn-baseline.json` returns 0.

- [ ] **Step 6: declare what arrived**

`@base-ui/react` is already a dependency. `drawer` and `direction` declare it too, `carousel` was not installed so
`embla-carousel-react` must not appear, and `class-variance-authority` is present. Run `pnpm exec knip` and add nothing
that has no consumer — constraint 5.

- [ ] **Step 7: add the drift job CI is missing**

§8.1 requires `--dry-run` on pull requests that touch `src/components/`. `ci.yml` already runs `pnpm design:lint` and
diffs the design system with a comment, but nothing reports registry drift. Add a job that runs `pnpm ui:diff --dry-run`
when the changed files include `packages/ui/src/components/`, and fails when a component has drifted with no matching
`docs/ui-drift/<component>.md` entry. Without it the ledger rots silently, because `pnpm ui:diff` otherwise only ever
runs by hand.

- [ ] **Step 8: commit** — `feat(ui): install the thirty-one base-luma primitives`

### Task 5: one scrim

**Files:**

- Create: `packages/ui/src/lib/overlay.ts`
- Modify: `packages/ui/src/components/{dialog,alert-dialog,drawer,sheet}.tsx`
- Create: `apps/web/__tests__/conventions/one-scrim.test.ts`

- [ ] **Step 1: write the failing test**

§8.2 pins one scrim so a dialog opened after a drawer never reads as a different product.

```ts
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const ui = new URL('../../../../packages/ui/src/', import.meta.url)
const read = (p: string) => readFileSync(new URL(p, ui), 'utf8')

describe('one scrim', () => {
  for (const c of ['dialog', 'alert-dialog', 'drawer', 'sheet']) {
    it(`${c} uses OVERLAY_CLASSNAME`, () => {
      const src = read(`components/${c}.tsx`)
      expect(src).toContain('OVERLAY_CLASSNAME')
      expect(src).not.toMatch(/bg-black\/\d+/)
    })
  }

  it('the constant is declared once', () => {
    expect(read('lib/overlay.ts')).toMatch(/export const OVERLAY_CLASSNAME/)
  })
})
```

- [ ] **Step 2: run to verify it fails** — the registry ships `bg-black/30` inline in each of the four.

- [ ] **Step 3: extract the constant** into `lib/overlay.ts` and point all four at it. The value is the registry's
      backdrop treatment plus the measured scrim:
      `fixed inset-0 isolate z-50 bg-black/30 duration-100     supports-backdrop-filter:backdrop-blur-sm data-open:animate-in data-open:fade-in-0 data-closed:animate-out     data-closed:fade-out-0`.
      Record the extraction in `docs/ui-drift/dialog.md` and the other three.

- [ ] **Step 4: run to verify it passes.**

- [ ] **Step 5: commit** — `feat(ui): pin one scrim across the four overlay components`

### Task 6: the eight hooks

**Files:**

- Create:
  `packages/ui/src/hooks/{use-mobile,use-preference,use-store,use-prefers-reduced-motion,use-scroll-collapse,use-tab-bar-hide,use-copy,use-share}.ts`
- Test: `packages/ui/__tests__/hooks/*.test.ts`

**Interfaces:** as declared in "Interfaces between tasks". `use-mobile` **replaces** the registry's version, which
`sidebar` imports and which exports only `useIsMobile` at 768px.

- [ ] **Step 1: write the failing breakpoint test**

The three ranges must not overlap. §8.2 records the reason: a drawer is a phone affordance and an iPad in portrait is
768 px, so a 768 px `useIsMobile` would put a drawer on a tablet.

```tsx
import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useIsBelowDesktop, useIsMobile, useIsTablet } from '../../src/hooks/use-mobile'

const at = (width: number) =>
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: matchWidth(q, width),
    media: q,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn()
  }))

describe.each([
  [375, { mobile: true, tablet: false, belowDesktop: true }],
  [639, { mobile: true, tablet: false, belowDesktop: true }],
  [640, { mobile: false, tablet: true, belowDesktop: true }],
  [768, { mobile: false, tablet: true, belowDesktop: true }],
  [1023, { mobile: false, tablet: true, belowDesktop: true }],
  [1024, { mobile: false, tablet: false, belowDesktop: false }]
])('at %ipx', (width, expected) => {
  it('reports exactly one range', () => {
    at(width)
    expect(renderHook(() => useIsMobile()).result.current).toBe(expected.mobile)
    expect(renderHook(() => useIsTablet()).result.current).toBe(expected.tablet)
    expect(renderHook(() => useIsBelowDesktop()).result.current).toBe(expected.belowDesktop)
  })
})
```

`matchWidth` is a small helper in the test file that evaluates a `(max-width: Npx)` / `(min-width: Npx)` query against a
width. Do not mock `window.innerWidth` — the hooks use `matchMedia`, and §7 requires no layout read during render.

- [ ] **Step 2: run to verify it fails** — 18 assertions, all failing, module not found.

- [ ] **Step 3: implement `use-mobile`** with `(max-width: 639.98px)`, `(min-width: 640px) and (max-width: 1023.98px)`
      and `(max-width: 1023.98px)`. The `.98` is deliberate: a plain `639px` leaves a one-pixel gap at fractional device
      widths.

- [ ] **Step 4: run to verify it passes.**

- [ ] **Step 5: implement the remaining seven, each with its own test.** `use-preference` wraps usehooks-ts
      `useLocalStorage` with `initializeWithValue: false`, so the server and the first client render agree and there is
      no hydration mismatch; a test asserts the first render returns the fallback even when localStorage holds a value.
      `use-store` is `use-preference` specialised to `all | pal | classic | sidestore`. `use-scroll-collapse` is the M8
      large-title observer and takes a sentinel ref. `use-tab-bar-hide` hides on scroll down past 80px and returns on
      scroll up, and does nothing under `prefers-reduced-motion`. `use-copy` and `use-share` wrap the Clipboard and Web
      Share APIs with a `copied` flag and a capability check. Where a usehooks-ts hook is deliberately not used, write
      the reason beside the replacement — §8.2.

- [ ] **Step 6: commit** — `feat(ui): add the eight storefront hooks`

### Task 7: the responsive dialog family

The most intricate component in the milestone. Everything in §8.2's "Responsive modal family" paragraph is a
requirement; read it before starting.

**Files:**

- Create: `packages/ui/src/components/responsive-dialog.tsx`, `responsive-alert-dialog.tsx`, `confirm-dialog.tsx`
- Test: `packages/ui/__tests__/components/responsive-dialog.test.tsx`

- [ ] **Step 1: write the failing shell test**

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogTitle
} from '../../src/components/responsive-dialog'

const open = () =>
  render(
    <ResponsiveDialog open>
      <ResponsiveDialogContent>
        <ResponsiveDialogTitle>Version History</ResponsiveDialogTitle>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )

describe('responsive dialog', () => {
  it('renders the drawer shell below 640px', () => {
    stubWidth(375)
    open()
    expect(screen.getByRole('dialog')).toHaveAttribute('data-slot', 'drawer-content')
  })

  it('renders the dialog shell at 640px and above', () => {
    stubWidth(640)
    open()
    expect(screen.getByRole('dialog')).toHaveAttribute('data-slot', 'dialog-content')
  })

  it('labels the dialog from the wrapper Title in both shells', () => {
    for (const width of [375, 640]) {
      stubWidth(width)
      const { unmount } = open()
      expect(screen.getByRole('dialog', { name: 'Version History' })).toBeInTheDocument()
      unmount()
    }
  })
})
```

The third assertion is the one that catches the real bug: Title and Description **must** come from the wrappers, because
each primitive registers its label with its own root, and a Base UI `Dialog.Title` inside a Drawer labels nothing.

- [ ] **Step 2: run to verify it fails.**

- [ ] **Step 3: implement the family.** One tree for the caller; a centred Base UI Dialog at 640 px and above, a Base UI
      Drawer below, chosen with `useIsMobile` from Task 6. Every part — `Content`, `Header`, `Title`, `Description`,
      `Body`, `Footer`, `Trigger`, `Close` — renders its shell's own primitive and adds nothing. Requirements that each
      need their own assertion: - A `DialogStateProvider` wraps both branches so a child closes through
      `useDialogContext()` without knowing its shell. - A shell-stack context accumulates `open` across every enclosing
      responsive shell, plain and alert both, and `Content` sets `overlayProps={{ forceRender: !ancestorOpen }}` — Base
      UI suppresses a nested popup's backdrop structurally, so a swap flow would otherwise open undimmed. - The drawer
      branch sets `--drawer-content-max-height: 92dvh` as a variable the primitive reads, never an overriding class. -
      `Content` sets no width. A dialog that wants one says so in its own `className` with `sm:max-w-*`, inert in the
      drawer's range. - `Footer` adds `flex-col-reverse` on the drawer so buttons stack in the same order in both
      shells. - `preventOutsideClose` routes every close through one confirmation for a dirty form. - Motion is the M8
      sheet contract: `--ease-sheet`, 400 ms.

- [ ] **Step 4: run to verify it passes**, then add a test per bullet above — seven more.

- [ ] **Step 5: build `confirm-dialog`** on the family: the assembled two-answer question, reached for before composing
      a confirmation by hand. Test that it renders both answers and calls `onConfirm` once.

- [ ] **Step 6: commit** — `feat(ui): add the responsive dialog family on Base UI`

### Task 8: the view-transition wrapper

**Files:**

- Create: `packages/ui/src/components/view-transition.tsx`
- Test: `packages/ui/__tests__/components/view-transition.test.tsx`

- [ ] **Step 1: write the failing test** — the wrapper renders children through when React's `ViewTransition` is absent,
      so jsdom suites never see an invalid element type. Assert the child is in the document with `ViewTransition`
      stubbed to `undefined`, and that no error is logged.

- [ ] **Step 2: run to verify it fails.**

- [ ] **Step 3: implement** — delegate to `React.unstable_ViewTransition` when present, render `children` when not.

- [ ] **Step 4: run to verify it passes.**

- [ ] **Step 5: commit** — `feat(ui): add the view-transition wrapper`

### Task 9: the sidebar, without its cookie

**Files:**

- Modify: `packages/ui/src/components/sidebar.tsx`
- Create: `docs/ui-drift/sidebar.md`
- Test: `packages/ui/__tests__/components/sidebar.test.tsx`

- [ ] **Step 1: write the failing test**

```tsx
import { readFileSync } from 'node:fs'
import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Sidebar, SidebarProvider } from '../../src/components/sidebar'

const src = readFileSync(new URL('../../src/components/sidebar.tsx', import.meta.url), 'utf8')

describe('sidebar', () => {
  it('writes no cookie', () => {
    expect(src).not.toContain('document.cookie')
    expect(src).not.toContain('SIDEBAR_COOKIE_NAME')
  })

  it('persists through use-preference', () => {
    expect(src).toContain('usePreference')
  })

  it('is 260px wide, the measured value', () => {
    expect(src).toContain('--sidebar-width')
    expect(src).toMatch(/SIDEBAR_WIDTH = ['"]260px['"]/)
  })

  it('renders without a cookie header available', () => {
    vi.stubGlobal('document', { ...document, cookie: undefined })
    expect(() =>
      render(
        <SidebarProvider>
          <Sidebar />
        </SidebarProvider>
      )
    ).not.toThrow()
  })
})
```

- [ ] **Step 2: run to verify it fails** — the registry version writes the cookie and is 16rem.

- [ ] **Step 3: adapt it.** Remove `SIDEBAR_COOKIE_NAME`, `SIDEBAR_COOKIE_MAX_AGE` and the `document.cookie` write;
      route `open` through `usePreference('sidebar', 'open')`; set `SIDEBAR_WIDTH` to `260px` — the measured value from
      the Astro sidebar — and keep `SIDEBAR_WIDTH_MOBILE` and `SIDEBAR_WIDTH_ICON`. Leave the `b` keyboard shortcut: it
      is client-side and costs nothing.

- [ ] **Step 4: run to verify it passes.**

- [ ] **Step 5: write `docs/ui-drift/sidebar.md`** — every divergence with file, line and reason, and a pointer to
      ADR 0032. Add the row to `docs/ui-drift/README.md`.

- [ ] **Step 6: commit** — `feat(ui): adopt the sidebar without its cookie persistence`

### Task 10: Part A gate

- [ ] **Step 1:** `pnpm check`
- [ ] **Step 2:** `pnpm test`
- [ ] **Step 3:** `pnpm --filter @altshelf/web build-storybook` — every primitive renders in both schemes
- [ ] **Step 4:** `pnpm exec knip`
- [ ] **Step 5:** open the pull request. Title:
      `feat(ui): milestone 4 part 1 — tokens, primitives and the responsive     dialog family`. Body names the five spec
      amendments, the two ADRs and the drift-ledger entries.

---

# Part B — the storefront components

Lands as one pull request: `feat(ui): milestone 4 part 2 — the storefront components`. Twenty-one components are ported
from Astro and thirteen are new. Finished when Storybook shows all thirty-four in both schemes with no axe violations.

## The component port recipe

Every ported component follows this. It is stated once; each task names only what differs.

1. **Read the Astro source** at `$ALTSOURCE_DIR/site/src/components/<Name>.astro` and the CSS classes it applies in
   `$ALTSOURCE_DIR/site/src/styles/global.css`. The markup is thin — 534 lines across all 21 — because the CSS carries
   the weight.
2. **Identify the primitive.** If the Astro version hand-rolls behaviour that a primitive owns — `role="radiogroup"` on
   buttons, a manual `aria-checked`, a keyboard handler, `showModal()` — that behaviour comes from the primitive now. If
   the component is markup only, compose it directly; there is no primitive to reach for.
3. **Write the failing test first.** Every component gets three assertions minimum: it renders its `data-slot`, it
   applies the ported class, and it has no axe violations. Interactive components add one assertion per behaviour the
   primitive is now responsible for.
4. **Build it** in `packages/ui/src/storefront/<name>.tsx`. Props are typed inline, `ref` is a regular prop, classes
   compose with `cn`, every part carries `data-slot`, strings arrive as props — never hard-coded — per
   `docs/patterns/localisation.md`, because milestone 5 adds `[locale]`.
5. **Keep the class, not the markup.** The ported CSS class is what makes parity possible. Do not re-express `.approw`'s
   `min-height: 87px; padding: 14px 16px; border-radius: 20px` as Tailwind utilities: arbitrary values are banned and
   the measured values must survive verbatim.
6. **Write the story** in `packages/ui/stories/storefront/<name>.stories.tsx` with representative data from the fixture
   corpus, both schemes through addon-themes.
7. **Run** `pnpm --filter @altshelf/ui test` and `pnpm check`, then commit one component per commit.

### Task 11: `pill` and `get` as button variants — the exemplar

Work this one fully before the rest; it establishes the shape.

**Files:**

- Modify: `packages/ui/src/components/button.tsx` — add the `pill` and `get` variants
- Create: `packages/ui/src/storefront/pill.tsx`
- Test: `packages/ui/__tests__/storefront/pill.test.tsx`
- Create: `docs/ui-drift/button.md`

**Interfaces:**

- Produces: `<Button variant="pill">`, `<Button variant="get">` and its `get-blue` / `get-glass` / `get-muted` tones;
  `<Pill href? label>`. Tasks 12, 25 and 27 use them.

- [ ] **Step 1: write the failing test**

```tsx
import { render, screen } from '@testing-library/react'
import { axe } from 'vitest-axe'
import { describe, expect, it } from 'vitest'
import { Pill } from '../../src/storefront/pill'

describe('pill', () => {
  it('renders a button with the pill class when it has no href', () => {
    render(<Pill label='Get' />)
    const el = screen.getByRole('button', { name: 'Get' })
    expect(el).toHaveClass('pill')
    expect(el).toHaveAttribute('data-slot', 'pill')
  })

  it('renders an anchor when it has an href', () => {
    render(<Pill href='/apps/x' label='Get' />)
    expect(screen.getByRole('link', { name: 'Get' })).toHaveClass('pill')
  })

  it('has no axe violations', async () => {
    const { container } = render(<Pill label='Get' />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
```

- [ ] **Step 2: run to verify it fails** — `pnpm --filter @altshelf/ui test -- pill`. Expected: FAIL, module not found.

- [ ] **Step 3: add the variants to `button.tsx`.** The measured values from the Astro sheet: `.pill` is
      `border-radius: 1000px; padding: 7px 16px` with the tinted ground; `.get` is
      `border-radius: 1000px; padding: 7px 16px; font-size: calc(13 * var(--u)); font-weight: 700;     color: var(--primary); background: color-mix(in srgb, var(--primary) 6%, transparent)`.
      The three tones are `.get-blue` (white on `--primary`), `.get-glass` (white on `rgba(255,255,255,0.25)` with
      `backdrop-filter: saturate(180%) blur(10px)`) and `.get-muted` (`--muted-foreground/50` on `--secondary/80`,
      `cursor: default`). Note the rename: the Astro class is `get-blue` and the colour is no longer blue — keep the
      class name for parity and record in `docs/ui-drift/button.md` that the name is historical.

- [ ] **Step 4: build `pill.tsx`** — renders `<Button variant="pill" render={href ? <a href={href} /> : undefined}>`,
      using Base UI's `render` prop rather than an `asChild` clone.

- [ ] **Step 5: run to verify it passes.**

- [ ] **Step 6: write the story and commit** — `feat(ui): add the pill and get button variants`

### Task 12: `app-row` on `Item`, and `readableTint`

**Files:**

- Create: `packages/ui/src/lib/tint.ts`, `packages/ui/src/storefront/app-row.tsx`
- Test: `packages/ui/__tests__/lib/tint.test.ts`, `packages/ui/__tests__/storefront/app-row.test.tsx`

**Interfaces:**

- Produces: `readableTint(hex: string, scheme: 'light' | 'dark'): string`, `normalizeTint(hex: string): string`, and
  `<AppRow entry label href link heading morph>`. Tasks 22, 25 and Part C's pages use `AppRow`.

- [ ] **Step 1: write the failing tint test**

§8.3 requires `readableTint` to be tested against the seed's real tint colours. A publisher's tint is arbitrary and may
be unreadable on either ground; `readableTint` darkens or lightens until it passes AA, and never changes hue.

```ts
import { describe, expect, it } from 'vitest'
import { contrast } from '../helpers/contrast'
import { normalizeTint, readableTint } from '../../src/lib/tint'

describe('normalizeTint', () => {
  it.each([
    ['#fff', '#ffffff'],
    ['fff', '#ffffff'],
    ['#FF383C', '#ff383c'],
    ['', '']
  ])('normalises %s to %s', (input, expected) => expect(normalizeTint(input)).toBe(expected))
})

describe('readableTint', () => {
  const REAL_TINTS = ['#007aff', '#ff383c', '#ffcc00', '#34c759', '#000000', '#ffffff', '#0f7e82']

  it.each(REAL_TINTS)('%s passes AA on the light ground', (tint) => {
    expect(contrast(readableTint(tint, 'light'), '#ffffff')).toBeGreaterThanOrEqual(4.5)
  })

  it.each(REAL_TINTS)('%s passes AA on the dark ground', (tint) => {
    expect(contrast(readableTint(tint, 'dark'), '#000000')).toBeGreaterThanOrEqual(4.5)
  })

  it('leaves a tint that already passes untouched', () => {
    expect(readableTint('#0f7e82', 'light')).toBe('#0f7e82')
  })
})
```

`#ffcc00` is the case that catches a naive implementation: yellow on white is 1.7 and needs substantial darkening.

- [ ] **Step 2: run to verify it fails.**

- [ ] **Step 3: implement `tint.ts`** — port `normalizeTint` from `$ALTSOURCE_DIR/site/src/lib/tint.mjs`, then add
      `readableTint`, which walks lightness in OKLCH while holding hue and chroma until contrast against the ground
      reaches 4.5. OKLCH is correct here and does not violate §8.3: this is a runtime computation on publisher data, not
      a stored token.

- [ ] **Step 4: run to verify it passes** — 15 assertions.

- [ ] **Step 5: write the failing app-row test**

```tsx
describe('app-row', () => {
  it('renders the item shell with the app-row slot', () => {
    render(<AppRow entry={entry} />)
    expect(screen.getByTestId('app-row')).toHaveAttribute('data-slot', 'app-row')
  })

  it('puts the icon in ItemMedia and the name in ItemTitle', () => {
    render(<AppRow entry={entry} />)
    expect(screen.getByRole('img', { hidden: true })).toHaveClass('app-icon')
    expect(screen.getByText(entry.app.name)).toBeInTheDocument()
  })

  it('is the link itself, not a wrapper around one', () => {
    render(<AppRow entry={entry} href='/apps/x' />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('data-slot', 'app-row')
    expect(link.querySelector('a')).toBeNull()
  })

  it('sets --tint from the app when it has one', () => {
    render(<AppRow entry={{ ...entry, app: { ...entry.app, tintColor: '#ffcc00' } }} />)
    expect(screen.getByTestId('app-row').style.getPropertyValue('--tint')).toBe('#ffcc00')
  })

  it('renders the name as h1 when heading is set', () => {
    render(<AppRow entry={entry} heading />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(entry.app.name)
  })

  it('carries the store and kind data attributes the store switch filters on', () => {
    render(<AppRow entry={entry} />)
    const el = screen.getByTestId('app-row')
    expect(el.dataset.stores).toBe('pal classic')
    expect(el.dataset.category).toBe(entry.app.category)
  })

  it('has no axe violations', async () => {
    const { container } = render(<AppRow entry={entry} />)
    expect(await axe(container)).toHaveNoViolations()
  })
})
```

The third assertion is the point of using `Item`: its `render` prop makes the row _be_ the link, so there is no nested
anchor and no wrapper div between the row and its click target.

- [ ] **Step 6: run to verify it fails.**

- [ ] **Step 7: build `app-row.tsx`** on `Item`: `ItemMedia variant="image"` holds the icon at the measured
      `size-[59px] rounded-[13px]` on phones and `lg:size-16 lg:rounded-[25%]` from 1000px — those two are already
      arbitrary values in the Astro source, so add `--app-icon-phone` and `--app-icon-radius` tokens in Task 2's file
      and use them; `ItemContent` holds `ItemTitle` (the name) and `ItemDescription` (subtitle, falling back to
      developer name); `ItemActions` holds the Get pill on phones and the `get` button from 1000px. Keep the `.approw`
      class for the measured geometry. `morph` sets `view-transition-name` for the icon.

- [ ] **Step 8: add the icon fallback §7.5 requires**

Every image component has an error boundary that swaps in the tinted initial tile, and a URL the indexer marked in
`image_health` renders the tile with no network attempt at all. Build `packages/ui/src/storefront/app-icon.tsx` on
shadcn `avatar`: `AvatarImage` for the icon, `AvatarFallback` for the tile, tinted through `readableTint` from Step 3 so
the initial stays legible on any publisher colour. Blur placeholders come from `apps.icon_blur`, the 12px base64 JPEG
milestone 3 already stores. Test: a failing image renders the fallback with the initial and no broken-image icon; an
image flagged unhealthy renders the fallback without issuing a request; `sizes` is always set.

- [ ] **Step 9: run to verify it passes**, write the stories, commit — `feat(ui): add app-row on the item primitive`

### Task 13: `shelf`

**Files:** create `packages/ui/src/storefront/shelf.tsx`; test `packages/ui/__tests__/storefront/shelf.test.tsx`; create
`docs/ui-drift/README.md` note.

- [ ] **Step 1: write the failing test.** Assert the list is a native scroll container — `overflow-x: auto` and
      `scroll-snap-type: x mandatory` come from the `.shelf-list` class — that the arrows are present but
      `display: none` below 1000px, that the arrows scroll by one column, and that `--shelf-col`, `--shelf-gap` and
      `--shelf-n` are honoured as custom properties. Also assert no `embla` class or attribute appears anywhere in the
      output.

- [ ] **Step 2: run to verify it fails.**

- [ ] **Step 3: build it** as a native snap strip with scroll-fade edges and hover arrows, per the `.shelf`,
      `.shelf-list` and `.shelf-arrow` classes. **Record the deliberate non-use of `carousel`** in
      `docs/ui-drift/README.md`: shadcn's `carousel` is embla, which replaces native `scroll-snap` with transforms; that
      changes iOS momentum and would fail parity at the phone widths. The same note explains why `scroll-area` is not
      used either — it substitutes a custom scrollbar for the native one, and the momentum _is_ the affordance.

- [ ] **Step 4: run to verify it passes**, story, commit — `feat(ui): add shelf as a native snap strip`

### Task 14: `ribbon`

- [ ] **Step 1: failing test** — the ribbon is a snap strip of label / value / sub triples on phones and a space-between
      flex row from 1000px; values use `font-variant-numeric: tabular-nums` so digits do not jitter, and
      `text-wrap: balance`. Assert the tabular-nums class is applied and that a `stores` prop filters items.
- [ ] **Step 2-4:** run, build on the `.ribbon` classes, run.
- [ ] **Step 5:** story, commit — `feat(ui): add the ribbon stat strip`

### Task 15: `feature-card`

- [ ] **Step 1: failing test** — the Today card: `aspect-ratio: 3 / 4`, `border-radius: 17px`, art with a blurred icon
      fallback, the `.today-protect` mask, eyebrow / title / blurb, and a bottom row on a blurred ground. Assert the
      eyebrow is not a heading (it is decorative), the title is, and that `sizes` is set on the image — §7.5 requires it
      on every image so phones never download desktop assets.
- [ ] **Step 2-4:** run, build on `.today*`, run.
- [ ] **Step 5:** story, commit — `feat(ui): add the feature card`

### Task 16: `news-card`

- [ ] **Step 1: failing test** — `.newscard` at `border-radius: 24px`, an optional tint ground, `sizes` present, the
      whole card is one link, and the date renders through the caller's locale rather than a hard-coded format —
      `docs/patterns/localisation.md`.
- [ ] **Step 2-4:** run, build, run.
- [ ] **Step 5:** story, commit — `feat(ui): add the news card`

### Task 17: the six markup-only components

`section-header`, `text`, `wordmark`, `footer`, `source-url-chip`, and `screenshots`' lightbox extracted as `lightbox`.
None has a primitive to reach for; each is composition and a class.

- [ ] **Step 1: write one failing test per component** — six files, each asserting the `data-slot`, the ported class and
      no axe violations. `text` is the prose wrapper with the `t-body-tall` scale and a `clamp` prop; `source-url-chip`
      shows a feed URL with a copy affordance on `use-copy` and **must not** show a file name or a hash — constraint 11;
      `wordmark` takes the source's name and applies `.wordmark-lockup`, with Chakra Petch only on STiX pages through
      the vendored subset.
- [ ] **Step 2-4:** run, build all six, run.
- [ ] **Step 5:** six stories, one commit — `feat(ui): add the six markup-only storefront components`

### Task 18: `nav-bar`

**Files:** create `packages/ui/src/storefront/nav-bar.tsx`; test likewise.

- [ ] **Step 1: failing test.** The iOS collapsing nav bar. Assert: the material child starts at `opacity: 0`; the bar
      gains `data-collapsed` when the sentinel scrolls under it, driven by `use-scroll-collapse` from Task 6; the title
      is `aria-hidden` until collapsed, then not; a page with no sentinel starts collapsed; the back chevron is a link
      with an accessible name; `tinted` keeps the chevron white until collapse. Mock `IntersectionObserver` and assert
      the observer is constructed with `rootMargin` equal to the negative bar height, because that is what makes the
      collapse fire at the right moment rather than one bar-height early.
- [ ] **Step 2-4:** run, build on `.navbar*`, run — seven assertions.
- [ ] **Step 5:** story with a scrollable canvas, commit — `feat(ui): add the collapsing nav bar`

### Task 19: `tab-bar`

- [ ] **Step 1: failing test.** The floating glass tab bar below 1000px. Assert: four items plus Settings; the current
      item has `aria-current="page"` and the heavier icon stroke; `use-tab-bar-hide` sets `data-hidden` past 80px on
      scroll down and clears it on scroll up; under `prefers-reduced-motion` it never hides; the Settings item is a
      button with `aria-haspopup="dialog"`, not a link; safe-area inset padding is applied.
- [ ] **Step 2-4:** run, build on `.tabbar`, run — six assertions.
- [ ] **Step 5:** story, commit — `feat(ui): add the floating tab bar`

### Task 20: `sidebar` composition

- [ ] **Step 1: failing test.** Composes Task 9's adopted primitive: `SidebarHeader` holds the icon and wordmark lockup
      at the measured `px-[25px] pt-[19px] pb-[14px]` — add tokens rather than arbitrary values; `SidebarMenu` holds the
      primary navigation with `SidebarMenuButton` at the measured `h-8 rounded-[6px]`; `SidebarMenuBadge` carries a
      source's app count; the store switch and theme toggle sit below; the GitHub link is in `SidebarFooter`. Assert it
      renders `collapsible="none"` for the storefront — the Astro sidebar is always visible from 1000px — and that
      `--sidebar-width` resolves to 260px.
- [ ] **Step 2-4:** run, build, run.
- [ ] **Step 5:** story, commit — `feat(ui): compose the storefront sidebar`

### Task 21: `store-switch` and `theme-toggle` on `toggle-group`

**Files:** create `packages/ui/src/storefront/{store-switch,theme-toggle,segmented.tsx}`; tests likewise.

- [ ] **Step 1: failing test for the store switch.** This is where hand-rolled ARIA is replaced. Assert: it is a Base UI
      toggle group in single-select mode with an accessible group name; exactly one item is pressed at a time; choosing
      one writes `localStorage.store` through `use-store` and sets `html[data-store]`; arrow keys move selection, which
      the Astro version did not support at all; the `rows` variant renders the sidebar shape and the `segmented` variant
      the phone shape, both from the same component; a list with no matching rows shows its empty message through
      `aria-live`.
- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: build `segmented.tsx`** as the shared shell — the measured `.segmented` is
      `padding: 2px; border-radius: 9px; background: var(--secondary)` and `.segment` is
      `height: 28px; padding: 0 10px; border-radius: 7px; font-size: 13px; font-weight: 500`. `@coss/segmented-control`
      was evaluated and rejected: it is a class bundle at `h-8.5 rounded-lg bg-muted` that would be overridden on every
      value. Record that in `docs/ui-drift/README.md`.
- [ ] **Step 4: build both consumers** on it, `theme-toggle` through next-themes' `setTheme`.
- [ ] **Step 5: run to verify they pass** — eleven assertions.
- [ ] **Step 6:** two stories, commit — `feat(ui): rebuild the store switch and theme toggle on toggle-group`

### Task 22: `screenshots`

- [ ] **Step 1: failing test.** Replaces ~25 lines of hand-written tablist keyboard navigation with Base UI `Tabs`.
      Assert: with both device families present, a tablist renders with iPhone and iPad tabs; with one, no tablist
      renders at all; arrow keys move between tabs and `Home`/`End` jump, none of which the Astro version did; each
      panel is a `shelf` with the measured column widths — 184px phones, 298px iPad — and the column counts per
      breakpoint; a tap opens the lightbox dialog with the right image and an accessible name; `sizes` is set on every
      image.
- [ ] **Step 2-4:** run, build on `Tabs` plus Task 13's `shelf` and Task 17's `lightbox`, run — nine assertions.
- [ ] **Step 5:** story, commit — `feat(ui): rebuild screenshots on the tabs primitive`

### Task 23: `permissions`

- [ ] **Step 1: failing test.** The permission cards: `.permcard` at `border-radius: 10px` on `--card`, a two-column
      item grid from the entitlement and privacy data. Assert each permission renders its human name and never its raw
      key — constraint 11 forbids identifiers on screen — and that an unknown key falls back to a readable label rather
      than rendering the key.
- [ ] **Step 2-4:** run, build, run.
- [ ] **Step 5:** story, commit — `feat(ui): add the permissions cards`

### Task 24: `sheet`, `action-sheet` and `settings-sheet`

The three parity-gated sheets. All three sit on Task 7's family.

- [ ] **Step 1: failing test for `sheet`.** Assert: it renders through `ResponsiveDialog`, so it is a drawer below 640px
      and a centred dialog above; the grabber renders only in the drawer branch; the close button has an accessible
      name; `wide` applies the `sheet-wide` utility from Task 2 rather than an arbitrary width; the title comes from the
      wrapper `Title` so it labels the dialog in both shells.
- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: build `sheet.tsx`.**
- [ ] **Step 4: failing test for `action-sheet`.** The iOS action sheet: a grouped list of actions and a separate Cancel
      row. Assert: actions render as links or buttons according to whether they have an `href`; a `copy` action copies
      through `use-copy` and swaps its label to a confirmation without navigating; the QR tiles render only from 640px;
      Cancel closes through `useDialogContext()` rather than its own state; `stores` filters rows.
- [ ] **Step 5: build `action-sheet.tsx`.**
- [ ] **Step 6: failing test for `settings-sheet`.** Appearance section holding `theme-toggle`, an About section of link
      rows, and the one-line store note. Assert the sections are labelled, that a source with no website renders no
      About section at all rather than an empty one, and that the note text arrives as a prop.
- [ ] **Step 7: build it, run all three.**
- [ ] **Step 8:** three stories, commit — `feat(ui): add the three sheets on the responsive family`

### Task 25: `source-card`, `trust-badge`, `health-dot`, `available-from`

New components, no parity baseline — App Store design freedom applies. All four are hub surfaces.

- [ ] **Step 1: failing tests, four files.** `source-card` is an `Item` with the source icon at the measured 50% radius,
      name, app count, trust badge, health dot and flags; assert the app count is pluralised through a prop and never a
      bare number with a hard-coded noun. `trust-badge` is a `Badge` with one variant per trust level from the
      registry's closed set, each with an accessible label — assert an unknown level renders nothing rather than an
      empty badge. `health-dot` is a `Tooltip` around a coloured dot; assert the dot alone is `aria-hidden` and the
      tooltip carries the text, so a screen reader gets words rather than a colour. `available-from` is an `ItemGroup`
      of carriers with a per-source install pill; assert it renders one row per carrier and that the canonical source is
      marked.
- [ ] **Step 2-4:** run, build all four, run.
- [ ] **Step 5:** four stories, commit — `feat(ui): add the source card, trust badge, health dot and available-from`

### Task 26: `notice-gate`, `notice-dialog`, `sensitive`

- [ ] **Step 1: failing tests.** `notice-gate` is the client component that shows a notice once per label class and
      remembers dismissal in `localStorage.notices` as JSON — assert it renders nothing on the server pass and after
      dismissal, that a malformed stored value is treated as "nothing dismissed" rather than throwing, and that it
      mounts before paint does not flash. `notice-dialog` is the notice itself on `confirm-dialog`. `sensitive` is the
      blur wrapper: assert it blurs when `html[data-nsfw]` is `blur`, reveals on activation, is reachable by keyboard
      with an accessible name that says what will be revealed, and re-blurs on remount.
- [ ] **Step 2-4:** run, build, run.
- [ ] **Step 5:** three stories, commit — `feat(ui): add the notice gate, notice dialog and sensitive wrapper`

### Task 27: `search-field`, `category-chip`, `filter-bar`, `empty-state`, `report-link`

- [ ] **Step 1: failing tests.** `search-field` is an `InputGroup` with a leading icon — the measured `.search-field` is
      `height: 38px; padding-left: 36px; border-radius: 9px` on phones and `height: 32px; border-radius: 4px` with a
      border from 1000px; assert `font-size: max(16px, 1rem)` survives, because anything under 16px makes iOS Safari
      zoom on focus. `category-chip` is a `Badge` that can act as a toggle. `filter-bar` is a `ButtonGroup` of chips
      with an `aria-live` result count — §7.11. `empty-state` is shadcn's `Empty` with our copy. `report-link` opens the
      report flow and is a link, not a button.
- [ ] **Step 2-4:** run, build all five, run.
- [ ] **Step 5:** five stories, commit — `feat(ui): add the search field, filters, empty state and report link`

### Task 28: every component has a story, and axe is clean

- [ ] **Step 1: write the failing coverage test**

```ts
import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const components = readdirSync(new URL('../../src/storefront/', import.meta.url)).filter((f) => f.endsWith('.tsx'))
const stories = readdirSync(new URL('../../stories/storefront/', import.meta.url), { recursive: true })

describe('story coverage', () => {
  for (const file of components) {
    const name = file.replace(/\.tsx$/, '')
    it(`${name} has a story`, () => {
      expect(stories).toContain(`${name}.stories.tsx`)
    })
  }
})
```

§8.4 makes stories the gallery, the test and the visual-regression target, so a component without one is invisible to
three systems at once.

- [ ] **Step 2: run to verify it fails**, fill every gap.
- [ ] **Step 3: run the stories as tests** — `pnpm --filter @altshelf/web test:stories`. addon-a11y runs axe on each.
- [ ] **Step 4: commit** — `test(ui): pin story coverage for every storefront component`

### Task 29: Part B gate

- [ ] **Step 1:** `pnpm check`
- [ ] **Step 2:** `pnpm test`
- [ ] **Step 3:** `pnpm --filter @altshelf/web build-storybook`, then read the gallery in both schemes
- [ ] **Step 4:** `pnpm exec knip`
- [ ] **Step 5:** open the pull request: `feat(ui): milestone 4 part 2 — the storefront components`. Body lists the
      three deliberate non-uses recorded in the drift ledger — `carousel`, `scroll-area`, `@coss/segmented-control` —
      and the behaviours the primitives added that the Astro originals lacked: arrow-key navigation on the store switch,
      the screenshots tablist and roving focus, and focus trapping in all three sheets.

---

# Part C — routes, single-source mode and the data seam

Lands as one pull request: `feat(web): milestone 4 part 3 — the storefront routes and single-source mode`. Finished when
both modes render every page and the end-to-end matrix is green on Chromium and WebKit.

Read `docs/patterns/data.md` before starting. The rules that bind every task here: server-first rendering, no page reads
cookies or headers, third-party feeds are fetched only by the indexer's fetcher — with single-source mode the one
documented exception, because it has no database to read from.

### Task 30: the repository seam

The seam is what makes single-source mode possible without a second set of pages, so it comes first and nothing above it
may import `@altshelf/db` directly.

**Files:**

- Create: `apps/web/data/repository.ts`, `apps/web/data/types.ts`
- Create: `apps/web/__tests__/conventions/one-repository.test.ts`
- Test: `apps/web/__tests__/data/repository.test.ts`

**Interfaces:** `CatalogRepository` and `repository()` as declared in "Interfaces between tasks". `Source`, `App`,
`AppDetail`, `Version` and `NewsItem` are zod-inferred view types in `data/types.ts` — **not** Drizzle row types, so a
schema change does not reach a component.

- [ ] **Step 1: write the failing conventions test**

```ts
import { readFileSync } from 'node:fs'
import { globSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const files = globSync('{app,modules}/**/*.{ts,tsx}', { cwd: new URL('../../', import.meta.url) })

describe('only the data layer knows the database', () => {
  for (const file of files) {
    it(`${file} does not import @altshelf/db`, () => {
      expect(readFileSync(file, 'utf8')).not.toMatch(/from ['"]@altshelf\/db/)
    })
  }
})
```

This is the sibling of milestone 3's `one-fetcher.test.ts`: that one keeps socket-opening in one place, this one keeps
database access in one place. Both fail the build rather than a review.

- [ ] **Step 2: run to verify it fails** — trivially passes today because `app/` has two files; it becomes load-bearing
      the moment Task 34 adds pages, and it must exist before them.

- [ ] **Step 3: write the failing repository test** — `repository()` returns the db implementation when `ALTSHELF_MODE`
      is unset and the feed implementation when it is `single`; it throws a named error when `ALTSHELF_MODE=single` and
      `ALTSHELF_SOURCE_URL` is absent, because a silent empty storefront is worse than a failed boot.

- [ ] **Step 4: define the types and the interface**, with a stub implementation that throws
      `new Error('not implemented')` so Tasks 31 and 32 have something to satisfy.

- [ ] **Step 5: run to verify it passes**, commit — `feat(web): add the catalogue repository seam`

### Task 31: the database implementation

**Files:** create `apps/web/data/db/{source,app,news}.ts`; test `apps/web/__tests__/data/db/*.test.ts`.

- [ ] **Step 1: write the failing cache-tag test.** §7.2 fixes which tags each query carries, and the indexer already
      calls `revalidateTag` with them — milestone 3 shipped that side. If a tag here is wrong, a source updates and the
      page never changes, which is invisible until someone complains.

```ts
describe('cache tags', () => {
  it('a source page is tagged source:<slug>', async () => {
    const tags = await tagsUsedBy(() => sourceOf('stix'))
    expect(tags).toEqual(['source:stix'])
  })

  it('an app page is tagged app:<bundleId> plus a source tag per carrier', async () => {
    const tags = await tagsUsedBy(() => appOf('stix', 'com.example.app'))
    expect(tags).toContain('app:com.example.app')
    expect(tags).toContain('source:stix')
  })

  it('the sources list is tagged catalog', async () => {
    expect(await tagsUsedBy(sourcesOf)).toEqual(['catalog'])
  })
})
```

- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: implement** each function as `'use cache'` with `cacheLife('hours')` and the tags above, reading through
      `@altshelf/db`'s repository from milestone 3 and mapping rows to the view types from Task 30. Map, do not pass
      rows through: a Drizzle row carries columns no component should see.
- [ ] **Step 4: run to verify it passes.**
- [ ] **Step 5:** commit — `feat(web): read the catalogue from the database under cache tags`

### Task 32: the single-source implementation

**Files:** create `apps/web/data/single/{feed,source,app,news}.ts`; test with MSW.

- [ ] **Step 1: write the failing test.** Fetches `ALTSHELF_SOURCE_URL` once and answers every method from that one
      parse — assert with MSW that two different methods produce exactly one request. Assert it parses with
      `@altshelf/core` and surfaces the parser's warnings without failing the page, that a feed which does not parse
      renders an error state rather than a blank page, and that an app absent from the feed returns `null` so the route
      can render a 404.
- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: implement** under `'use cache'` with `cacheLife('hours')`. This is the one place outside the indexer
      that fetches a third-party feed; add the exemption to `one-fetcher.test.ts`'s allow-list with the reason in a
      comment, and assert the allow-list has exactly two entries so a third cannot be added quietly.
- [ ] **Step 4: run to verify it passes.**
- [ ] **Step 5:** commit — `feat(web): add the single-source feed data layer`

### Task 33: the root shell

**Files:** modify `apps/web/app/layout.tsx`; create `apps/web/app/globals.css` and
`apps/web/modules/shell/preference-script.tsx`; test all three.

- [ ] **Step 1: write the failing test.** §7.3's contract. Assert: one `<script>` with an `id` in the head, at most
      twenty lines, no dependencies; it sets `html[data-store]` and `html[data-nsfw]` from localStorage before paint;
      next-themes runs with `attribute="class"` and `storageKey="theme"`; a malformed localStorage value falls back to
      the default rather than throwing; the skip link is the first focusable element; `color-scheme` is set. Assert the
      script contains no `document.write` and reads localStorage inside `try`/`catch`, because a browser with site data
      blocked must still paint.
- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: create the app's own stylesheet.**

`apps/web` has none today. §8.3: it opens with a bare `@layer` statement pinning the cascade order **before** any
`@import`, then imports `@altshelf/ui/styles/globals.css`. Get that order wrong and Tailwind decides layer precedence
for itself, so component classes start losing to utilities unpredictably — and the parity screens then fail in ways that
look random. Test that the first non-comment line is the `@layer` statement.

- [ ] **Step 4: build the layout and the script.**
- [ ] **Step 5: run to verify it passes.**
- [ ] **Step 6:** commit — `feat(web): add the root shell and the preference script`

### Task 34: the `(single)` route group

The five parity-gated pages. Their markup decides whether the gate passes.

**Files:** create
`apps/web/app/(single)/{page,apps/page,apps/[bundleId]/page,apps/[bundleId]/versions/page,news/page}.tsx` plus
`layout.tsx`, `loading.tsx` and `error.tsx` for the group.

- [ ] **Step 1: write the failing test per page** — five files. Each asserts the page renders from the repository stub,
      that the shell is the `(single)` one — Home, Apps, News and Settings, no Sources and no submit, per §7.9 — and
      that `generateMetadata` produces a title, description, canonical and Open Graph fields.
- [ ] **Step 2: run to verify they fail.**
- [ ] **Step 3: build the five pages** by composing Part B's components. `app/` holds only pages, layouts, loading,
      error and route handlers — feature code goes in `modules/<feature>/` per §7.1. Each page marks its large-title
      collapse point with the nav sentinel Task 18's hook observes. The versions and add sheets are the sheets from Task
      24, opened from these pages.
- [ ] **Step 4: run to verify they pass.**
- [ ] **Step 5:** commit — `feat(web): add the single-source storefront pages`

### Task 35: the `(hub)/sources/[slug]` tree

**Files:** create
`apps/web/app/(hub)/sources/[slug]/{page,apps/page,apps/[bundleId]/page,apps/[bundleId]/versions/page,news/page}.tsx`
plus the group `layout.tsx`.

- [ ] **Step 1: write the failing test per page** — the same five shapes against the db repository, plus: the `(hub)`
      shell renders the sidebar and tab bar with Home, Apps, Sources, News and Settings; a slug absent from the database
      renders `notFound()`; the source header shows the trust badge and health dot from Task 25; these pages are **not**
      enumerated in `generateStaticParams`, per §7.2, so assert the file exports none.
- [ ] **Step 2: run to verify they fail.**
- [ ] **Step 3: build them.** New surface, so App Store design freedom applies — this is where the source storefront
      gets the treatment the Astro site never had.
- [ ] **Step 4: run to verify they pass.**
- [ ] **Step 5:** commit — `feat(web): add the hub source storefront pages`

### Task 36: `proxy.ts`

- [ ] **Step 1: write the failing test.** In single-source mode `/`, `/apps`, `/apps/*` and `/news` rewrite to the
      `(single)` group; in hub mode they do not rewrite at all; `/sources`, `/submit` and `/api/v1/*` are never
      rewritten; the proxy reads only `process.env`, never a cookie or a header, so §7.2 holds.
- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: implement.**
- [ ] **Step 4: run to verify it passes.**
- [ ] **Step 5:** commit — `feat(web): rewrite the single-source routes in the proxy`

### Task 37: the end-to-end matrix

**Files:** create `apps/web/__e2e-tests__/{storefront,sheets,preferences,single-mode}.spec.ts`.

- [ ] **Step 1: write the failing specs.** Eight widths — 320, 360, 375, 430, 768, 1024, 1280, 1920 — times two schemes,
      on Chromium and WebKit. Per §15: no horizontal overflow on any page this milestone ships; sheets open and close;
      the store switch hides and shows rows; the blur reveals; a dismissed notice stays dismissed across a reload;
      single-source mode renders. The overflow assertion is
      `expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)`, run on
      every page at every width — that one line catches most of what a port breaks.
- [ ] **Step 2: run to verify they fail** — `pnpm e2e`.
- [ ] **Step 3: fix what they find.** Expect real failures here; a 320px width finds the component that assumed 375.
- [ ] **Step 4: run to verify they pass** on both engines.
- [ ] **Step 5:** commit — `test(web): add the storefront end-to-end matrix`

### Task 38: Part C gate

- [ ] **Step 1:** `pnpm check` && `pnpm test` && `pnpm e2e`
- [ ] **Step 2:** `pnpm build` — the static shell prerenders and no page is dynamic. Read the build output and confirm
      every route is marked static or PPR, not dynamic. A page that turned dynamic means something read a cookie or a
      header; find it before merging.
- [ ] **Step 3:** `pnpm size-limit` — §7.10's client budget
- [ ] **Step 4:** open the pull request: `feat(web): milestone 4 part 3 — the storefront routes and single-source mode`

---

# Part D — parity, DESIGN.md and the milestone gate

Lands as one pull request: `feat(ui): milestone 4 part 4 — the parity gate and the design document`. This is the part
that closes the milestone and lets the Astro site retire.

### Task 39: the parity harness

**Files:** create `apps/web/scripts/parity.ts`, `apps/web/__e2e-tests__/parity.config.ts`.

- [ ] **Step 1: write the harness's own test first.** The harness is code, and a harness that reports 0% because it
      screenshotted the same site twice is the worst possible outcome. Assert: it refuses to run without
      `$ALTSOURCE_DIR`; it refuses if the two base URLs resolve to the same origin; the diff function returns 100% for a
      black versus white image and 0% for an image against itself.
- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: build the harness.**

It builds and serves the Astro site from `$ALTSOURCE_DIR` and the Next site from this repository, then screenshots both
at the eight widths in both schemes for the six gated screens: home, the apps list, an app page, the versions sheet, the
add sheet and the settings sheet.

**The key-colour normalisation.** Before each Astro screenshot, inject a stylesheet setting the new key colour, so both
sides render teal and the comparison measures layout rather than the deliberate brand change:

```ts
await page.addStyleTag({
  content: ':root { --tint-readable: #0f7e82; --tint-readable-dark: #6fb49f; --tint: #0f7e82 }'
})
```

Nothing else may be injected. Everything the gate is for — geometry, type, spacing, radii, shadows — stays compared.
Print the injected rule in the report so a reader can see exactly what was normalised.

- [ ] **Step 4: run to verify it passes.**
- [ ] **Step 5:** commit — `test(web): add the parity harness with key-colour normalisation`

### Task 40: run parity and account for every difference

- [ ] **Step 1: run it** — 96 comparisons: 6 screens x 8 widths x 2 schemes.
- [ ] **Step 2: fix every screen over 0.5%.** Expect the five Task 2 hazards to surface here if any were missed: a
      whole-scheme failure points at `light-dark()`, a whole-desktop-dark failure at the 1000px `--background` override,
      a uniform type failure at `--u`.
- [ ] **Step 3: account for every remaining difference, including those under the threshold.**
      `docs/patterns/storefront-parity.md` is explicit: the threshold exists for antialiasing and subpixel text, not for
      a component that moved four pixels. Write each one into the pull request body in the required form:
      `"app page 375 dark: 0.31% — the Get pill is 1px taller because the new font stack rounds up. Accepted."` A
      difference with no cause is a bug, not a rounding artefact.
- [ ] **Step 4: commit the baselines** under `apps/web/__e2e-tests-snapshots__/`, in the same commit as the code that
      produced them — never a bulk snapshot update.
- [ ] **Step 5:** commit — `test(web): record the milestone 4 parity baselines`

### Task 41: `design:sync`, `brand.css` and the DTCG file

**Files:** modify `packages/ui/scripts/design-md.ts`; create `packages/ui/scripts/brand-css.ts`; modify
`apps/web/package.json`'s `prebuild`; test all three.

- [ ] **Step 1: write the failing drift test.** §15's design-system row: the committed frontmatter and
      `tokens.dtcg.json` must equal what `design:sync` generates from `globals.css`, so the document and the tokens
      cannot disagree.

```ts
describe('design.md is generated, not written', () => {
  it('the committed frontmatter equals the generated one', async () => {
    expect(await generateFrontmatter()).toEqual(committedFrontmatter())
  })

  it('the committed DTCG file equals the generated one', async () => {
    expect(await generateDtcg()).toEqual(JSON.parse(readFileSync(dtcgPath, 'utf8')))
  })

  it('brand.css declares every colour token in both schemes', async () => {
    const css = await generateBrandCss()
    for (const token of colourTokens()) {
      expect(css).toMatch(new RegExp(`:root[^}]*${token}:`))
      expect(css).toMatch(new RegExp(`\\.dark[^}]*${token}:`))
    }
  })
})
```

- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: extend the sync script.**

Milestone 1 already wired `design-md.ts` to emit the colour and spacing frontmatter and to write
`apps/web/public/brand.css` and `packages/ui/tokens.dtcg.json`, so this step is smaller than it looks. What it does
**not** yet emit is the rest of what §8.5 requires, and `pnpm design:lint` says so today:

```
warning  typography  No typography tokens defined.
info     rounded     No 'rounded' section defined. Corner rounding will fall back to agent defaults.
```

Add both. `typography` carries both scales as `phone-*` and `desktop-*` entries for large-title, title-1, title-2,
title-3, headline, body, callout, subhead, footnote and caption, each with family, size, weight and line height —
generated from the `--fs-*`, `--lh-*` and `--fw-*` properties and the two `@media (min-width: 1000px)` blocks, never
hand-written. `rounded` carries xs 5, sm 9, md 12, lg 17, xl 24 and pill 1000 px from `@theme inline`. `components`
stays a declared omission until the storefront components exist, which is what the lint's fourth finding records.

Then add the `brand.css` copy to `prebuild` beside the existing `DESIGN.md` copy, so `altshelf.app/design.md` and
`altshelf.app/brand.css` are both served. §8.5: those two URLs plus `AGENTS.md` are what an agent needs to build
something on-brand without reading the code.

- [ ] **Step 4: run to verify it passes**, and run `pnpm design:lint` — it must report zero warnings, not just zero
      errors.
- [ ] **Step 5:** commit — `feat(ui): generate the design frontmatter, brand.css and the DTCG tokens`

### Task 42: the `DESIGN.md` body

**Files:** modify `DESIGN.md` — the twelve body sections of §8.5's table.

- [ ] **Step 1: write the failing structure test.** Assert every one of the twelve headings is present — Overview,
      Colors, Typography, Layout, Elevation & Depth, Shapes, Motion, Components, Copy and voice, Composition,
      Anti-patterns, Do's and Don'ts — that the Components section names every component in `src/storefront/` and
      `src/components/`, and that Anti-patterns is a numbered list, because §8.5 requires a list an agent can check
      itself against.
- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: write the body.** Dark-scheme values go in the Colors table, because the design.md spec has no theme
      modes. The Anti-patterns list must include, numbered: cards inside cards; a second accent; arbitrary Tailwind
      values; Lucide or Radix; gradients or glass on every surface; a centred dialog on a phone; a sheet without the iOS
      curve; tinted text without `readableTint`; an image without `sizes`; an identifier on screen. The Components
      section records, per component, its anatomy, the reference it was measured from, and its story.
- [ ] **Step 4: run to verify it passes**, then `pnpm design:lint` and `pnpm design:sync` and confirm the frontmatter
      did not change — the body is hand-written, the frontmatter is generated, and Task 41's test enforces the line.
- [ ] **Step 5:** commit — `docs: write the DESIGN.md body`

### Task 43: close the milestone

- [ ] **Step 1:** `pnpm check`, `pnpm test`, `pnpm e2e`, `pnpm build`, `pnpm exec knip`, `pnpm size-limit`
- [ ] **Step 2:** `pnpm lighthouse` against a preview — §7.10's budgets: LCP 2.5s, CLS 0.1, TBT 200ms
- [ ] **Step 3: deploy single-source mode** with `ALTSHELF_MODE=single` and
      `ALTSHELF_SOURCE_URL=https://stixzoor.github.io/altsource/source.pal.json`, and confirm it renders identically to
      today's site. This is §16's third acceptance criterion and the reason milestone 7's content move is not needed
      here.
- [ ] **Step 4: verify no local path leaked** —
      `git log -p origin/main..HEAD | grep -nE '/Users/|/home/|ALTSOURCE_DIR=' | grep -v '\$ALTSOURCE_DIR'` returns
      nothing. Constraint 12, and the repository is destined to be public.
- [ ] **Step 5: open the pull request** — `feat(ui): milestone 4 part 4 — the parity gate and the design document`. Body
      carries the parity table, every accounted-for difference, and the Lighthouse numbers.

---

## Milestone acceptance

From spec §16. All three must hold before the milestone is closed.

1. **Parity screenshots pass per §15** — 96 comparisons under 0.5%, every remaining difference named and explained in
   the Part D pull request, with the injected normalisation rule printed in the report.
2. **The WebKit and Chromium matrix is green** — eight widths, two schemes, both engines.
3. **A single-source deploy of STiX renders identically to today's site.**

And the milestone's own additions: every UI and storefront component has a story and no axe violations in either scheme;
`DESIGN.md` frontmatter, `tokens.dtcg.json` and `brand.css` are generated and drift-tested; `design.md lint` passes;
`/design.md` and `/brand.css` are served.

## Deferred out of this milestone

Recorded against a milestone, per constraint 13. Nothing here is silent.

| Deferred                                                                                          | Against     | Why                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The `@ogimagecn` registry entry and Open Graph image generation                                   | Milestone 5 | §7.7 puts OG images with the hub pages. The URL §8.1 names 404s and needs finding; the `registries` object is created empty in Task 1 so the slot exists.                                                                                                  |
| Hub home, `/apps` browse and search, canonical app pages, `/sources` directory, `/news`, `/about` | Milestone 5 | §16 assigns them. This milestone ships the `(single)` group and the `(hub)/sources/<slug>` tree only.                                                                                                                                                      |
| The `[locale]` segment and `next-intl`                                                            | Milestone 5 | §18. Every component built here takes strings as props so the segment can be added without touching them.                                                                                                                                                  |
| The submit form and the GitHub App flow                                                           | Milestone 6 | §10. `/submit` is not routed in this milestone.                                                                                                                                                                                                            |
| The AltShelf icon, wordmark, header and Open Graph mark                                           | Milestone 7 | §14 is explicit that the identity is milestone 7's design pass, generated from a brand module. `probably.ninja/altpublisher` is recorded as a reference for it, alongside the AltStore gradient `linear-gradient(315deg, #025267, #0f7e82 50%)`.           |
| An "AltShelf is not affiliated with AltStore" statement                                           | Milestone 5 | No disclaimer exists anywhere in the repository today, and adopting AltStore's brand teal makes one worth having. §9's `/about` page is milestone 5's, and that is where it belongs.                                                                       |
| `manifest.ts`, `robots.ts`, `sitemap.ts`                                                          | Milestone 5 | §7.1 lists them among the routes, but the sitemap enumerates sources, canonical apps and news, and the manifest needs the AltShelf icon from milestone 7. Nothing in milestone 4 can populate either.                                                      |
| The "Deploy your own" README button                                                               | Milestone 8 | §7.9 describes it and §16 assigns the deploy-your-own README section to milestone 8. Task 43 proves the mode works; the button that markets it comes later.                                                                                                |
| Keeping `--label-divider` as its own token                                                        | —           | Abandoned, not deferred: reading the Astro stylesheet showed it is used only as the search field's border and the sidebar's edge, which is exactly what `--input` and `--sidebar-border` mean. It maps, and the earlier claim that it could not was wrong. |
