# AltShelf M1a — Foundation: repository, tooling, CI, shell, deploy

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** complete — merged in [#1](https://github.com/STiXzoOR/altshelf/pull/1) with milestone 1b. Its steps were
followed rather than ticked; the milestone acceptance section is the record.

**Goal:** A public `altshelf` monorepo on pnpm 12 and Turborepo, with Next.js 16.3 and a shadcn Luma UI package on Base
UI and Hugeicons, oxlint and oxfmt as the only linter and formatter, a tested house lint plugin that bans index files,
Lucide and Radix, vitest, Storybook, Playwright, lefthook, commitlint, changesets, knip, size-limit and Lighthouse CI
wired, GitHub Actions green, and an empty shell page deployed to Vercel with previews.

**Architecture:** shadcn's monorepo template scaffolds `apps/web` and `packages/ui`; everything the template ships for
ESLint and Prettier is removed and replaced with oxlint and oxfmt. Versions live once in the pnpm catalog. Every package
exposes modules through per-module `exports`; nothing is a barrel. Tests live in `__tests__/` beside nothing.
Conventions that can be tested are tested.

**Tech Stack:** pnpm 12.3, Turborepo 2.10, TypeScript 7.0, Next.js 16.3, React 19.2, Tailwind 4.3, shadcn 4.20 (`luma`
preset, `--base base`), `@base-ui/react` 1.7, `@hugeicons/react` 1.1, next-themes 0.4, oxlint 1.81 + `oxlint-tsgolint`,
oxfmt 0.66, vitest 4.1, Testing Library 16, Storybook 10.6, Playwright 1.62, lefthook 2.1, commitlint 21, changesets 3,
knip 6, size-limit 13, Lighthouse CI 0.15.

**Spec:** `docs/specs/2026-09-02-altshelf-design.md` — sections 0, 3, 7.1–7.3, 7.10, 8.1–8.4, 15, 16 (milestone 1), 17.
Plan M1b covers §3.5 (root documents, AGENTS.md, `docs/patterns`), §8.5 (DESIGN.md) and the `.github` templates.

## Global Constraints

- The repository is **public**. Nothing committed may contain a home directory, an absolute local path, a machine name,
  a scratch path, or a reference to the maintainer's other projects. Grep staged files for `/Users/`, `~/`,
  `/private/tmp`, `Vault`, `Work/` before every commit.
- **No barrel files.** No `index.ts`, `index.tsx`, `index.js`, `index.mjs` anywhere. No `export * from`. Every package
  lists modules in `exports`.
- **No Lucide, no Radix, no vaul.** Icons are Hugeicons. Primitives are Base UI.
- **TypeScript 7** (`typescript@7.0.2`); `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
  `verbatimModuleSyntax` in the Next preset.
- **pnpm 12.3.0** via corepack; every shared dependency version is declared once in `pnpm-workspace.yaml` `catalog:` and
  referenced as `catalog:`.
- **Conventional Commits** with scopes from: `web`, `ui`, `core`, `db`, `indexer`, `registry`, `cli`, `stix`, `docs`,
  `ci`, `lint`, `deps`, `release`, `repo`.
- **oxfmt style:** `printWidth: 120`, no semicolons, single quotes, `jsxSingleQuote`, `trailingComma: "none"`. Run
  `pnpm format` before every commit.
- Tests are not colocated: `__tests__/` mirrors the source; end-to-end tests in `apps/web/__e2e-tests__/`.
- Files kebab-case; hooks `use-<thing>.ts`; imports ordered externals → workspace → `@/` → relative.
- Comments explain why, never what.
- Task 1 created this repository; every path below is relative to its root. The plan was written before the repository
  existed, so a few steps describe scaffolding it from a parent directory.

---

### Task 1: Scaffold the monorepo and strip what we do not use

**Files:**

- Create (by the shadcn template): `apps/web/**`, `packages/ui/**`, `packages/typescript-config/**`, `turbo.json`,
  `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`
- Delete: `.eslintrc.js`, `.prettierrc`, `.prettierignore`, `packages/eslint-config/`, `apps/web/eslint.config.js`,
  `packages/ui/eslint.config.js`, `packages/ui/tsconfig.lint.json`, `AGENTS.md` (the template's), `README.md` (the
  template's)
- Move: `packages/typescript-config/` → `tooling/typescript/`
- Create: `LICENSE`, `README.md`, `.node-version`

**Interfaces:**

- Produces: workspace packages `@altshelf/web` (apps/web), `@altshelf/ui` (packages/ui), `@altshelf/typescript-config`
  (tooling/typescript); the `exports` map of `@altshelf/ui`: `./styles/globals.css`, `./postcss.config`, `./lib/*`,
  `./components/*`, `./hooks/*`.

- [ ] **Step 1: Confirm the toolchain**

Run (from the parent directory of `altsource`):

```bash
node --version && corepack --version && corepack pnpm@12.3.0 --version
```

Expected: `v24.x.y`, a corepack version, `12.3.0`. If `corepack` is missing: `npm install -g corepack@latest`.

- [ ] **Step 2: Scaffold with the shadcn monorepo template, on pnpm, Luma, Base UI**

Run from the parent directory of `altsource`:

```bash
corepack pnpm@12.3.0 dlx shadcn@4.20.1 init --monorepo --template next --base base --preset luma --name altshelf --rtl --pointer -y
```

Expected: "Project initialization completed." and a new `altshelf/` directory containing `apps/web`, `packages/ui`,
`packages/typescript-config`, `pnpm-workspace.yaml` and `pnpm-lock.yaml` (because the command ran through pnpm). If
`package-lock.json` appears instead, delete it and `node_modules`, then run `corepack pnpm@12.3.0 install` inside
`altshelf/`.

- [ ] **Step 3: Remove ESLint, Prettier and the template's placeholders**

Run inside `altshelf/`:

```bash
rm -f .eslintrc.js .prettierrc .prettierignore apps/web/eslint.config.js packages/ui/eslint.config.js packages/ui/tsconfig.lint.json AGENTS.md README.md
rm -r packages/eslint-config
mkdir -p tooling && git mv -k packages/typescript-config tooling/typescript 2>/dev/null || mv packages/typescript-config tooling/typescript
```

- [ ] **Step 4: Rename the scope and the app**

Run inside `altshelf/` (GNU sed):

```bash
grep -rl --exclude-dir=node_modules --exclude=pnpm-lock.yaml '@workspace/' . | xargs sed -i 's#@workspace/#@altshelf/#g'
sed -i 's#"name": "web"#"name": "@altshelf/web"#' apps/web/package.json
sed -i 's#"name": "altshelf"#"name": "altshelf-monorepo"#' package.json
```

Then edit by hand:

`tooling/typescript/package.json`:

```json
{
  "name": "@altshelf/typescript-config",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "license": "MIT",
  "files": ["base.json", "nextjs.json", "node.json", "react-library.json"]
}
```

In `package.json` (root) remove the `devDependencies` entries `@altshelf/eslint-config`, `prettier`,
`prettier-plugin-tailwindcss`; in `apps/web/package.json` and `packages/ui/package.json` remove
`@altshelf/eslint-config`, `eslint`, and the `lint` and `format` scripts (they are rewritten in Task 5).

In `packages/ui/package.json` change the exports key `"./globals.css"` to `"./styles/globals.css"` and add
`"sideEffects": ["**/*.css"]`:

```json
"sideEffects": ["**/*.css"],
"exports": {
  "./styles/globals.css": "./src/styles/globals.css",
  "./postcss.config": "./postcss.config.mjs",
  "./lib/*": "./src/lib/*.ts",
  "./components/*": "./src/components/*.tsx",
  "./hooks/*": "./src/hooks/*.ts"
}
```

In `apps/web/app/layout.tsx` change `import "@altshelf/ui/globals.css"` to `import '@altshelf/ui/styles/globals.css'`.

In `apps/web/tsconfig.json` delete the `"@altshelf/ui/*": ["../../packages/ui/src/*"]` paths entry: `exports` resolves
it. (If Task 3's typecheck cannot resolve `@altshelf/ui/components/button`, restore the entry with a comment saying
why.)

- [ ] **Step 5: Workspace file, Node version, licence, README, gitignore**

`pnpm-workspace.yaml` (replace whatever the template wrote; the catalog is filled in Task 2):

```yaml
packages:
  - apps/*
  - packages/*
  - tooling/*
  - sources/*
  - lint
```

`.node-version`:

```
24
```

`LICENSE` — the MIT text with `Copyright (c) 2026 AltShelf contributors`.

`README.md`:

````markdown
# AltShelf

Every AltStore source, on one shelf. An open-source, App Store-style hub over every public AltStore, AltStore PAL and
SideStore source, with each source rendered as its own storefront.

Status: foundation. See `docs/` for the design spec and milestone plans.

## Develop

```sh
corepack enable
pnpm install
pnpm dev          # http://localhost:3000
pnpm check        # lint, format, types — the gate before "done"
pnpm test
```
````

MIT licensed.

```

Append to `.gitignore`:
```

# test and build artefacts

test-artifacts/ test-results/ storybook-static/ .pnpm-store/ *.tsbuildinfo

````

- [ ] **Step 6: Install and prove the shell still builds**

Run:
```bash
corepack pnpm@12.3.0 install
pnpm --filter @altshelf/web exec next build
````

Expected: `pnpm install` finishes without peer warnings about eslint; `next build` prints the route table with `/` and
finishes with no errors.

- [ ] **Step 7: Init git and commit**

```bash
git init -b main
git add -A
git -c commit.gpgsign=false commit -m "chore(repo): scaffold monorepo from the shadcn Luma template on Base UI, without ESLint or Prettier"
```

---

### Task 2: pnpm 12, the catalog, workspace policy, root scripts

**Files:**

- Modify: `package.json`, `pnpm-workspace.yaml`, `apps/web/package.json`, `packages/ui/package.json`, `.npmrc`

**Interfaces:**

- Produces: root scripts `build`, `dev`, `web`, `ui`, `check`, `lint:check`, `lint:fix`, `format`, `format:check`,
  `typecheck`, `test`, `e2e`, `storybook`, `ui:add`, `ui:diff`, `changeset`, `prepare`; every dependency version
  referenced as `catalog:`.

- [ ] **Step 1: Pin the package manager with its integrity hash**

Run:

```bash
corepack use pnpm@12.3.0
```

Expected: `package.json` now has `"packageManager": "pnpm@12.3.0+sha512.…"`.

- [ ] **Step 2: Write `pnpm-workspace.yaml`**

```yaml
packages:
  - apps/*
  - packages/*
  - tooling/*
  - sources/*
  - lint

# The catalog is the single version source. Manifests reference "catalog:" and never a literal.
catalog:
  '@base-ui/react': 1.7.0
  '@changesets/changelog-github': 1.0.0
  '@changesets/cli': 3.0.1
  '@commitlint/cli': 21.2.2
  '@commitlint/config-conventional': 21.2.2
  '@google/design.md': 0.4.0
  '@hookform/resolvers': 5.9.1
  '@hugeicons/core-free-icons': 4.3.0
  '@hugeicons/react': 1.1.10
  '@lhci/cli': 0.15.1
  '@playwright/test': 1.62.1
  '@size-limit/file': 13.0.3
  '@storybook/addon-a11y': 10.6.0
  '@storybook/addon-docs': 10.6.0
  '@storybook/addon-themes': 10.6.0
  '@storybook/addon-vitest': 10.6.0
  '@storybook/nextjs-vite': 10.6.0
  '@storybook/react': 10.6.0
  '@tailwindcss/postcss': 4.3.3
  '@tanstack/react-query': 5.102.8
  '@testing-library/dom': 10.4.1
  '@testing-library/jest-dom': 7.0.1
  '@testing-library/react': 16.3.3
  '@testing-library/user-event': 14.6.7
  '@types/node': 24.13.3
  '@types/react': 19.2.18
  '@types/react-dom': 19.2.5
  '@vitejs/plugin-react': 6.1.1
  '@vitest/browser-playwright': 4.1.11
  babel-plugin-react-compiler: 1.0.0
  class-variance-authority: 0.7.1
  clsx: 2.1.1
  eslint-plugin-simple-import-sort: 14.0.0
  eslint-plugin-turbo: 2.10.12
  jsdom: 30.0.1
  knip: 6.34.0
  lefthook: 2.1.12
  next: 16.3.4
  next-themes: 0.4.6
  oxfmt: 0.66.0
  oxlint: 1.81.0
  oxlint-tsgolint: 7.0.2001
  react: 19.2.8
  react-dom: 19.2.8
  react-hook-form: 7.87.0
  shadcn: 4.20.1
  size-limit: 13.0.3
  storybook: 10.6.0
  tailwind-merge: 3.6.0
  tailwindcss: 4.3.3
  tinyglobby: 0.2.17
  tsdown: 0.22.14
  turbo: 2.10.12
  tw-animate-css: 1.4.0
  typescript: 7.0.2
  usehooks-ts: 3.1.1
  vite: 8.2.2
  vitest: 4.1.11
  yaml: 2.9.0
  zod: 4.5.4

linkWorkspacePackages: true

# One-day cooldown on new releases (pnpm's default), except our own packages and the tools we pin deliberately.
# A package we must pin the day it ships gets a version-pinned entry with a dated comment and is pruned a day later.
minimumReleaseAge: 1440
minimumReleaseAgeExclude:
  - '@altshelf/*'
  - '@types/*'
  - oxlint
  - oxfmt
  - oxlint-tsgolint
  - shadcn

# The cooldown guards resolution on a maintainer's machine; CI and fresh clones install the committed lockfile without re-verifying it.
trustLockfile: true

trustPolicy: no-downgrade
# A trust downgrade on a version published more than 30 days ago is history, not a takeover signal.
trustPolicyIgnoreAfter: 43200

# Audited build-script allowlist. One reason per line; everything not listed does not run scripts.
allowBuilds:
  sharp: true # libvips native bindings
  '@parcel/watcher': true # native file watching used by Storybook and Tailwind
  esbuild: true # native binary download
  lefthook: true # installs git hooks on postinstall
  '@takumi-rs/core': true # native renderer, milestone 5
  oxlint-tsgolint: true # native tsgo binary
```

- [ ] **Step 3: Move every version into the catalog**

Edit `package.json` (root):

```json
{
  "name": "altshelf-monorepo",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "license": "MIT",
  "engines": { "node": ">=24" },
  "scripts": {
    "build": "turbo run build",
    "dev": "turbo run dev --filter=@altshelf/web",
    "web": "pnpm --filter @altshelf/web",
    "ui": "pnpm --filter @altshelf/ui",
    "check": "pnpm lint:check && pnpm format:check && turbo run typecheck --concurrency=50%",
    "lint:check": "oxlint --type-aware .",
    "lint:fix": "oxlint --type-aware --fix .",
    "format": "oxfmt .",
    "format:check": "oxfmt --check .",
    "typecheck": "turbo run typecheck",
    "test": "turbo run test",
    "e2e": "pnpm --filter @altshelf/web e2e",
    "storybook": "pnpm --filter @altshelf/web storybook",
    "ui:add": "pnpm --filter @altshelf/ui exec shadcn add",
    "ui:diff": "pnpm --filter @altshelf/ui exec shadcn add --diff",
    "changeset": "changeset",
    "prepare": "lefthook install --force"
  },
  "devDependencies": {
    "@altshelf/typescript-config": "workspace:*",
    "@changesets/changelog-github": "catalog:",
    "@changesets/cli": "catalog:",
    "@commitlint/cli": "catalog:",
    "@commitlint/config-conventional": "catalog:",
    "@size-limit/file": "catalog:",
    "eslint-plugin-simple-import-sort": "catalog:",
    "eslint-plugin-turbo": "catalog:",
    "knip": "catalog:",
    "lefthook": "catalog:",
    "oxfmt": "catalog:",
    "oxlint": "catalog:",
    "oxlint-tsgolint": "catalog:",
    "size-limit": "catalog:",
    "turbo": "catalog:",
    "typescript": "catalog:"
  }
}
```

Keep the `packageManager` line Step 1 wrote.

`apps/web/package.json`:

```json
{
  "name": "@altshelf/web",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "typecheck": "next typegen && tsc --pretty --noEmit",
    "test": "vitest run --project unit",
    "test:stories": "vitest run --project storybook",
    "e2e": "playwright test",
    "storybook": "storybook dev -p 6006 --no-open",
    "build-storybook": "storybook build"
  },
  "dependencies": {
    "@altshelf/ui": "workspace:*",
    "next": "catalog:",
    "next-themes": "catalog:",
    "react": "catalog:",
    "react-dom": "catalog:"
  },
  "devDependencies": {
    "@altshelf/typescript-config": "workspace:*",
    "@altshelf/vitest-config": "workspace:*",
    "@playwright/test": "catalog:",
    "@storybook/addon-a11y": "catalog:",
    "@storybook/addon-docs": "catalog:",
    "@storybook/addon-themes": "catalog:",
    "@storybook/addon-vitest": "catalog:",
    "@storybook/nextjs-vite": "catalog:",
    "@tailwindcss/postcss": "catalog:",
    "@testing-library/dom": "catalog:",
    "@testing-library/jest-dom": "catalog:",
    "@testing-library/react": "catalog:",
    "@testing-library/user-event": "catalog:",
    "@types/node": "catalog:",
    "@types/react": "catalog:",
    "@types/react-dom": "catalog:",
    "@vitejs/plugin-react": "catalog:",
    "@vitest/browser-playwright": "catalog:",
    "babel-plugin-react-compiler": "catalog:",
    "jsdom": "catalog:",
    "storybook": "catalog:",
    "tinyglobby": "catalog:",
    "typescript": "catalog:",
    "vite": "catalog:",
    "vitest": "catalog:"
  }
}
```

(`@altshelf/vitest-config` is created in Task 6; pnpm tolerates the reference once the package exists. Until then, leave
the line out and add it in Task 6.)

`packages/ui/package.json`:

```json
{
  "name": "@altshelf/ui",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "sideEffects": ["**/*.css"],
  "scripts": {
    "typecheck": "tsc --pretty --noEmit",
    "test": "vitest run"
  },
  "dependencies": {
    "@base-ui/react": "catalog:",
    "@hugeicons/core-free-icons": "catalog:",
    "@hugeicons/react": "catalog:",
    "class-variance-authority": "catalog:",
    "clsx": "catalog:",
    "next-themes": "catalog:",
    "react": "catalog:",
    "react-dom": "catalog:",
    "tailwind-merge": "catalog:",
    "tw-animate-css": "catalog:",
    "usehooks-ts": "catalog:",
    "zod": "catalog:"
  },
  "devDependencies": {
    "@altshelf/typescript-config": "workspace:*",
    "@tailwindcss/postcss": "catalog:",
    "@types/node": "catalog:",
    "@types/react": "catalog:",
    "@types/react-dom": "catalog:",
    "shadcn": "catalog:",
    "tailwindcss": "catalog:",
    "typescript": "catalog:",
    "vitest": "catalog:"
  },
  "exports": {
    "./styles/globals.css": "./src/styles/globals.css",
    "./postcss.config": "./postcss.config.mjs",
    "./lib/*": "./src/lib/*.ts",
    "./components/*": "./src/components/*.tsx",
    "./hooks/*": "./src/hooks/*.ts"
  }
}
```

Remove `lucide-react` (Task 8 replaces it) and `@turbo/gen`.

`.npmrc` stays empty (every pnpm setting is in the workspace file).

- [ ] **Step 4: Reinstall and verify**

```bash
pnpm install
pnpm ls --depth 0 --filter @altshelf/web | grep -E 'next|react'
```

Expected: install succeeds with the lockfile rewritten against the catalog; the listing shows `next 16.3.4`,
`react 19.2.8`.

- [ ] **Step 5: Commit**

```bash
git add -A && git -c commit.gpgsign=false commit -m "chore(deps): pnpm 12 with the catalog as the single version source and an audited build allowlist"
```

---

### Task 3: TypeScript 7 and the presets

**Files:**

- Create: `tooling/typescript/node.json`
- Modify: `tooling/typescript/base.json`, `tooling/typescript/nextjs.json`, `tooling/typescript/react-library.json`,
  `apps/web/tsconfig.json`, `packages/ui/tsconfig.json`, `tsconfig.json`

**Interfaces:**

- Produces: `@altshelf/typescript-config/base.json`, `/nextjs.json`, `/node.json`, `/react-library.json`.

- [ ] **Step 1: Write the presets**

`tooling/typescript/base.json`:

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "display": "Base",
  "compilerOptions": {
    "composite": false,
    "incremental": false,
    "declaration": true,
    "declarationMap": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "module": "esnext",
    "moduleResolution": "bundler",
    "target": "esnext",
    "lib": ["esnext", "dom", "dom.iterable"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "useUnknownInCatchVariables": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "verbatimModuleSyntax": true,
    "stableTypeOrdering": true
  },
  "exclude": ["node_modules"]
}
```

`tooling/typescript/nextjs.json`:

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "display": "Next.js",
  "extends": "./base.json",
  "compilerOptions": {
    "plugins": [{ "name": "next" }],
    "jsx": "preserve",
    "noEmit": true,
    "declaration": false,
    "declarationMap": false,
    "allowJs": true
  }
}
```

`tooling/typescript/react-library.json`:

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "display": "React library",
  "extends": "./base.json",
  "compilerOptions": { "jsx": "react-jsx", "noEmit": true }
}
```

`tooling/typescript/node.json`:

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "display": "Node",
  "extends": "./base.json",
  "compilerOptions": { "lib": ["esnext"], "types": ["node"], "noEmit": true }
}
```

`apps/web/tsconfig.json`:

```json
{
  "extends": "@altshelf/typescript-config/nextjs.json",
  "compilerOptions": { "paths": { "@/*": ["./*"] } },
  "include": [
    "next-env.d.ts",
    "next.config.ts",
    "**/*.ts",
    "**/*.tsx",
    "**/*.mts",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts"
  ],
  "exclude": ["node_modules", "storybook-static", "test-artifacts"]
}
```

`packages/ui/tsconfig.json`:

```json
{
  "extends": "@altshelf/typescript-config/react-library.json",
  "include": ["src", "stories", "scripts", "__tests__", "vitest.config.mts"],
  "exclude": ["node_modules", "dist"]
}
```

Root `tsconfig.json`:

```json
{ "extends": "@altshelf/typescript-config/node.json", "include": ["lint", "tooling"] }
```

- [ ] **Step 2: Typecheck every workspace**

```bash
pnpm --filter @altshelf/web typecheck && pnpm --filter @altshelf/ui typecheck
```

Expected: both exit 0. `next typegen` writes `.next/types`. If `tsc` reports that TypeScript 7 rejects an option, that
option is not in the list above; remove it and note why in a comment.

- [ ] **Step 3: Commit**

```bash
git add -A && git -c commit.gpgsign=false commit -m "chore(repo): TypeScript 7 with shared presets instead of project references"
```

---

### Task 4: oxlint, oxfmt and the tested house plugin

**Files:**

- Create: `.oxlintrc.json`, `.oxfmtrc.jsonc`, `lint/package.json`, `lint/altshelf-style.mjs`, `lint/tsconfig.json`,
  `lint/vitest.config.mts`, `lint/__tests__/altshelf-style.test.ts`, `lint/__tests__/fixtures/.oxlintrc.json`,
  `lint/__tests__/fixtures/index.ts`, `lint/__tests__/fixtures/uses-lucide.tsx`,
  `lint/__tests__/fixtures/uses-radix.tsx`, `lint/__tests__/fixtures/uses-vaul.tsx`,
  `lint/__tests__/fixtures/image-without-sizes.tsx`, `lint/__tests__/fixtures/image-with-sizes.tsx`,
  `lint/__tests__/fixtures/clean.tsx`

**Interfaces:**

- Produces: oxlint plugin `altshelf-style` with rules `no-index-files`, `no-lucide`, `no-radix`, `next-image-sizes`;
  root scripts `lint:check`, `lint:fix`, `format`, `format:check` work on the whole tree.

- [ ] **Step 1: The lint workspace package**

`lint/package.json`:

```json
{
  "name": "@altshelf/lint",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": { "typecheck": "tsc --pretty --noEmit", "test": "vitest run" },
  "devDependencies": {
    "@altshelf/typescript-config": "workspace:*",
    "@types/node": "catalog:",
    "oxlint": "catalog:",
    "typescript": "catalog:",
    "vitest": "catalog:"
  }
}
```

`lint/tsconfig.json`:

```json
{ "extends": "@altshelf/typescript-config/node.json", "include": ["__tests__/**/*.ts", "vitest.config.mts"] }
```

`lint/vitest.config.mts`:

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { include: ['__tests__/**/*.test.ts'], environment: 'node' }
})
```

- [ ] **Step 2: Fixtures and the failing tests**

`lint/__tests__/fixtures/.oxlintrc.json`:

```json
{
  "plugins": [],
  "jsPlugins": ["../../altshelf-style.mjs"],
  "categories": { "correctness": "off" },
  "rules": {
    "altshelf-style/no-index-files": "error",
    "altshelf-style/no-lucide": "error",
    "altshelf-style/no-radix": "error",
    "altshelf-style/next-image-sizes": "error"
  }
}
```

`lint/__tests__/fixtures/index.ts`:

```ts
export const anything = 1
```

`lint/__tests__/fixtures/uses-lucide.tsx`:

```tsx
import { Check } from 'lucide-react'

export function Tick() {
  return <Check />
}
```

`lint/__tests__/fixtures/uses-radix.tsx`:

```tsx
import * as Dialog from '@radix-ui/react-dialog'

export function Modal() {
  return <Dialog.Root />
}
```

`lint/__tests__/fixtures/uses-vaul.tsx`:

```tsx
import { Drawer } from 'vaul'

export function Sheet() {
  return <Drawer.Root />
}
```

`lint/__tests__/fixtures/image-without-sizes.tsx`:

```tsx
import Image from 'next/image'

export function Icon() {
  return <Image src='/icon.png' alt='' fill />
}
```

`lint/__tests__/fixtures/image-with-sizes.tsx`:

```tsx
import Image from 'next/image'

export function Icon() {
  return <Image src='/icon.png' alt='' fill sizes='64px' />
}
```

`lint/__tests__/fixtures/clean.tsx`:

```tsx
import { Button } from '@base-ui/react/button'

export function Ok() {
  return <Button />
}
```

`lint/__tests__/altshelf-style.test.ts`:

```ts
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const here = path.dirname(fileURLToPath(import.meta.url))
const fixtures = path.join(here, 'fixtures')
const require = createRequire(import.meta.url)
const oxlintBin = path.join(path.dirname(require.resolve('oxlint/package.json')), 'bin', 'oxlint')

function lint(file: string): string[] {
  const result = spawnSync(
    process.execPath,
    [oxlintBin, '-c', path.join(fixtures, '.oxlintrc.json'), '--format', 'json', path.join(fixtures, file)],
    {
      encoding: 'utf8',
      cwd: fixtures
    }
  )
  const parsed = JSON.parse(result.stdout) as { diagnostics: { code: string }[] }
  return parsed.diagnostics.map((d) => d.code)
}

describe('altshelf-style', () => {
  it('rejects any file named index.*', () => {
    expect(lint('index.ts')).toContainEqual(expect.stringContaining('no-index-files'))
  })

  it('rejects lucide-react', () => {
    expect(lint('uses-lucide.tsx')).toContainEqual(expect.stringContaining('no-lucide'))
  })

  it('rejects @radix-ui/* and vaul', () => {
    expect(lint('uses-radix.tsx')).toContainEqual(expect.stringContaining('no-radix'))
    expect(lint('uses-vaul.tsx')).toContainEqual(expect.stringContaining('no-radix'))
  })

  it('requires sizes on a filled next/image', () => {
    expect(lint('image-without-sizes.tsx')).toContainEqual(expect.stringContaining('next-image-sizes'))
    expect(lint('image-with-sizes.tsx')).not.toContainEqual(expect.stringContaining('next-image-sizes'))
  })

  it('passes a clean file', () => {
    expect(lint('clean.tsx')).toEqual([])
  })
})
```

- [ ] **Step 3: Run the tests to see them fail**

```bash
pnpm install && pnpm --filter @altshelf/lint test
```

Expected: FAIL, because `lint/altshelf-style.mjs` does not exist (oxlint reports a config error, `JSON.parse` fails or
diagnostics are empty).

- [ ] **Step 4: Write the plugin**

`lint/altshelf-style.mjs`:

```js
/**
 * House rules for the AltShelf monorepo, run by oxlint as a JS plugin.
 * Each rule exists because a design decision in the spec forbids the thing:
 * index files hide module boundaries, Lucide and Radix are not our icon set or primitive library,
 * and a filled next/image without `sizes` downloads the desktop asset on a phone.
 */

const INDEX_FILE = /(^|[\\/])index\.(ts|tsx|js|jsx|mjs|cjs|mts|cts)$/

const noIndexFiles = {
  meta: {
    type: 'problem',
    docs: { description: 'Forbid files named index.* — every module is imported by its own path.' }
  },
  create(context) {
    return {
      Program(node) {
        if (INDEX_FILE.test(context.filename)) {
          context.report({
            node,
            message:
              'index files are forbidden; export the module under its own name and list it in package.json exports.'
          })
        }
      }
    }
  }
}

function importBan(name, matches, message) {
  return {
    meta: { type: 'problem', docs: { description: message } },
    create(context) {
      return {
        ImportDeclaration(node) {
          const source = String(node.source.value)
          if (matches(source)) {
            context.report({ node, message: `${message} (imported "${source}")` })
          }
        }
      }
    }
  }
}

const noLucide = importBan(
  'no-lucide',
  (s) => s === 'lucide-react' || s.startsWith('lucide-react/'),
  'Lucide is not used; import icons from @hugeicons/core-free-icons through @hugeicons/react.'
)

const noRadix = importBan(
  'no-radix',
  (s) =>
    s.startsWith('@radix-ui/') ||
    s === 'radix-ui' ||
    s.startsWith('radix-ui/') ||
    s === 'vaul' ||
    s.startsWith('vaul/'),
  'Radix and vaul are not used; primitives come from @base-ui/react.'
)

const nextImageSizes = {
  meta: {
    type: 'problem',
    docs: { description: 'A next/image with `fill` must declare `sizes`, or phones download the desktop asset.' }
  },
  create(context) {
    const imageNames = new Set()
    return {
      ImportDeclaration(node) {
        if (node.source.value !== 'next/image') {
          return
        }
        for (const specifier of node.specifiers) {
          if (specifier.type === 'ImportDefaultSpecifier') {
            imageNames.add(specifier.local.name)
          }
        }
      },
      JSXOpeningElement(node) {
        if (node.name.type !== 'JSXIdentifier' || !imageNames.has(node.name.name)) {
          return
        }
        const attributes = node.attributes.filter((a) => a.type === 'JSXAttribute')
        const has = (name) => attributes.some((a) => a.name.name === name)
        if (has('fill') && !has('sizes')) {
          context.report({ node, message: 'next/image with `fill` needs a `sizes` attribute.' })
        }
      }
    }
  }
}

export default {
  meta: { name: 'altshelf-style' },
  rules: {
    'no-index-files': noIndexFiles,
    'no-lucide': noLucide,
    'no-radix': noRadix,
    'next-image-sizes': nextImageSizes
  }
}
```

- [ ] **Step 5: Run the tests to see them pass**

```bash
pnpm --filter @altshelf/lint test
```

Expected: 5 passed. If oxlint's JSON `code` field uses a different shape (for example `altshelf-style(no-lucide)`), the
`stringContaining` matchers still pass; if diagnostics come back empty, print `result.stderr` in the helper and fix the
plugin shape (`meta.name` must be `altshelf-style`).

- [ ] **Step 6: Root lint and format configuration**

`.oxlintrc.json`:

```jsonc
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["import", "react", "typescript", "unicorn", "oxc", "promise", "jsx-a11y", "nextjs", "vitest"],
  "jsPlugins": ["eslint-plugin-simple-import-sort", "eslint-plugin-turbo", "./lint/altshelf-style.mjs"],
  "categories": { "correctness": "warn", "suspicious": "warn", "perf": "warn" },
  "env": { "browser": true, "node": true, "es2026": true },
  "ignorePatterns": [
    "**/node_modules/**",
    "**/.next/**",
    "**/dist/**",
    "**/storybook-static/**",
    "**/coverage/**",
    "**/test-artifacts/**",
    "**/test-results/**",
    "lint/__tests__/fixtures/**",
    "pnpm-lock.yaml"
  ],
  "rules": {
    "oxc/no-barrel-file": ["error", { "threshold": 0 }],
    "simple-import-sort/exports": "error",
    "simple-import-sort/imports": [
      "error",
      {
        "groups": [
          [
            "^react",
            "^next",
            "^(?!@\\/)@?\\w",
            "^@altshelf(/.*|$)",
            "^@/(.*)$",
            "^\\.\\.(?!/?$)",
            "^\\.\\./?$",
            "^\\./(?=.*/)(?!/?$)",
            "^\\.(?!/?$)",
            "^\\./?$",
            "^\\u0000"
          ]
        ]
      }
    ],
    "turbo/no-undeclared-env-vars": "warn",
    "curly": ["error", "all"],
    "eqeqeq": ["warn", "always", { "null": "ignore" }],
    "require-await": "warn",
    "react/jsx-curly-brace-presence": ["error", { "props": "never", "children": "never" }],
    "altshelf-style/no-index-files": "error",
    "altshelf-style/no-lucide": "error",
    "altshelf-style/no-radix": "error",
    "altshelf-style/next-image-sizes": "error"
  }
}
```

The fixtures directory is ignored because it exists to violate the rules.

`.oxfmtrc.jsonc`:

```jsonc
{
  // Prettier-compatible defaults the maintainer already uses elsewhere, so editors and habits carry over.
  "printWidth": 120,
  "tabWidth": 2,
  "semi": false,
  "singleQuote": true,
  "jsxSingleQuote": true,
  "trailingComma": "none",
  "bracketSpacing": true,
  "proseWrap": "always",
  "sortPackageJson": false,
  "ignorePatterns": [
    "pnpm-lock.yaml",
    "**/AGENTS.md",
    "**/CLAUDE.md",
    "**/.next/**",
    "**/storybook-static/**",
    "**/test-artifacts/**"
  ]
}
```

- [ ] **Step 7: Format the tree, then lint it**

```bash
pnpm format && pnpm lint:check && pnpm format:check
```

Expected: `oxfmt` rewrites the template files into house style; `oxlint` reports 0 errors (warnings are acceptable; fix
any error). If `--type-aware` complains that `oxlint-tsgolint` is missing, it is a catalog entry; run `pnpm install`.

- [ ] **Step 8: Commit**

```bash
git add -A && git -c commit.gpgsign=false commit -m "chore(lint): oxlint and oxfmt only, with a tested house plugin banning index files, Lucide and Radix"
```

---

### Task 5: Turborepo tasks and the `check` gate

**Files:**

- Modify: `turbo.json`, `apps/web/package.json`, `packages/ui/package.json`, `lint/package.json`,
  `tooling/typescript/package.json`

**Interfaces:**

- Produces: turbo tasks `build`, `dev`, `typecheck`, `test`, `build-storybook`; package-scoped `@altshelf/web#build`.

- [ ] **Step 1: Write `turbo.json`**

```jsonc
{
  "$schema": "https://turbo.build/schema.json",
  "ui": "tui",
  "globalDependencies": ["**/.env.*local", "pnpm-lock.yaml"],
  "globalEnv": ["CI", "NODE_ENV", "VERCEL_ENV"],
  "tasks": {
    // Only build, typecheck and build-storybook are cached. Lint, format and test are run fresh so a green is a real green.
    "build": {
      "dependsOn": ["^build"],
      "inputs": ["$TURBO_DEFAULT$", ".env*"],
      "outputs": ["dist/**", ".next/**", "!.next/cache/**", "!.next/dev/**", "!.next/trace", "!.next/diagnostics/**"]
    },
    "@altshelf/web#build": {
      "dependsOn": ["^build"],
      "env": ["NEXT_PUBLIC_SITE_URL"],
      "outputs": [".next/**", "!.next/cache/**", "!.next/dev/**", "!.next/trace", "!.next/diagnostics/**"]
    },
    // No dependsOn: every package's exports resolve to source, so typecheck never needs a built dist.
    "typecheck": {},
    "test": { "cache": false, "outputs": [] },
    "build-storybook": { "dependsOn": ["^build"], "outputs": ["storybook-static/**"] },
    "dev": { "cache": false, "persistent": true }
  }
}
```

- [ ] **Step 2: Run the gate**

```bash
pnpm check && pnpm test
```

Expected: `pnpm check` runs lint, format check and `turbo run typecheck` across `@altshelf/web`, `@altshelf/ui`,
`@altshelf/lint`; `pnpm test` runs the lint package's vitest and reports "no test files" for `ui` and `web` until later
tasks add them (add `"passWithNoTests": true` to a package's vitest config if vitest exits non-zero on an empty suite).

- [ ] **Step 3: Commit**

```bash
git add -A && git -c commit.gpgsign=false commit -m "chore(repo): turborepo tasks — build and typecheck cached, the rest fresh; pnpm check is the gate"
```

---

### Task 6: The vitest preset and the index-file ban as a test

**Files:**

- Create: `tooling/vitest/package.json`, `tooling/vitest/node.ts`, `tooling/vitest/jsdom.ts`,
  `tooling/vitest/setup-jsdom.ts`, `tooling/vitest/tsconfig.json`, `apps/web/vitest.config.mts`,
  `apps/web/__tests__/conventions/no-index-files.test.ts`, `packages/ui/vitest.config.mts`
- Modify: `apps/web/package.json` (add `@altshelf/vitest-config`), `packages/ui/package.json`

**Interfaces:**

- Produces: `@altshelf/vitest-config/node` exporting `nodeProject(overrides?)`, `@altshelf/vitest-config/jsdom`
  exporting `jsdomProject(overrides?)`, `@altshelf/vitest-config/setup-jsdom`.

- [ ] **Step 1: The preset package**

`tooling/vitest/package.json`:

```json
{
  "name": "@altshelf/vitest-config",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "exports": {
    "./node": "./node.ts",
    "./jsdom": "./jsdom.ts",
    "./setup-jsdom": "./setup-jsdom.ts"
  },
  "scripts": { "typecheck": "tsc --pretty --noEmit" },
  "dependencies": {
    "@testing-library/jest-dom": "catalog:",
    "@vitejs/plugin-react": "catalog:",
    "jsdom": "catalog:",
    "vitest": "catalog:"
  },
  "devDependencies": {
    "@altshelf/typescript-config": "workspace:*",
    "@types/node": "catalog:",
    "typescript": "catalog:"
  }
}
```

`tooling/vitest/tsconfig.json`:

```json
{ "extends": "@altshelf/typescript-config/node.json", "include": ["*.ts"] }
```

`tooling/vitest/node.ts`:

```ts
import type { ViteUserConfig } from 'vitest/config'

type TestConfig = NonNullable<ViteUserConfig['test']>

export function nodeProject(overrides: TestConfig = {}): TestConfig {
  return {
    environment: 'node',
    include: ['__tests__/**/*.test.ts'],
    passWithNoTests: true,
    ...overrides
  }
}
```

`tooling/vitest/jsdom.ts`:

```ts
import type { ViteUserConfig } from 'vitest/config'

type TestConfig = NonNullable<ViteUserConfig['test']>

export function jsdomProject(overrides: TestConfig = {}): TestConfig {
  return {
    environment: 'jsdom',
    globals: true,
    include: ['__tests__/**/*.test.{ts,tsx}'],
    setupFiles: ['@altshelf/vitest-config/setup-jsdom'],
    // Uncapped jsdom workers starve the editor on a laptop; three is enough for our suites.
    maxWorkers: Number(process.env.VITEST_MAX_WORKERS ?? 3),
    passWithNoTests: true,
    ...overrides
  }
}
```

`tooling/vitest/setup-jsdom.ts`:

```ts
import '@testing-library/jest-dom/vitest'
```

- [ ] **Step 2: The web app's vitest config (unit project only for now)**

`apps/web/vitest.config.mts`:

```ts
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

import { jsdomProject } from '@altshelf/vitest-config/jsdom'

const root = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': root } },
  test: {
    projects: [{ extends: true, test: { ...jsdomProject(), name: 'unit' } }]
  }
})
```

`packages/ui/vitest.config.mts`:

```ts
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

import { jsdomProject } from '@altshelf/vitest-config/jsdom'

export default defineConfig({ plugins: [react()], test: jsdomProject() })
```

Add `"@altshelf/vitest-config": "workspace:*"` and `"@vitejs/plugin-react": "catalog:"` to the devDependencies of
`apps/web` and `packages/ui`, then `pnpm install`.

- [ ] **Step 3: The failing conventions test**

`apps/web/__tests__/conventions/no-index-files.test.ts`:

```ts
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { glob } from 'tinyglobby'
import { expect, it } from 'vitest'

// Two levels up from apps/web is the repository root.
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..')

it('has no index files anywhere in the repository', async () => {
  const files = await glob('**/index.{ts,tsx,js,jsx,mjs,cjs,mts,cts}', {
    cwd: repoRoot,
    ignore: [
      '**/node_modules/**',
      '**/.next/**',
      '**/dist/**',
      '**/storybook-static/**',
      '**/.turbo/**',
      'lint/__tests__/fixtures/**'
    ]
  })
  expect(files).toEqual([])
})
```

- [ ] **Step 4: Prove the test can fail, then that it passes**

```bash
echo 'export const x = 1' > packages/ui/src/index.ts
pnpm --filter @altshelf/web test
```

Expected: FAIL listing `packages/ui/src/index.ts`.

```bash
rm packages/ui/src/index.ts
pnpm --filter @altshelf/web test
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git -c commit.gpgsign=false commit -m "test(repo): shared vitest presets and a test that fails on any index file"
```

---

### Task 7: The shell — system fonts, theme provider, one Luma button

**Files:**

- Modify: `apps/web/app/layout.tsx`, `apps/web/app/page.tsx`, `apps/web/next.config.ts`,
  `packages/ui/src/styles/globals.css`, `apps/web/components/theme-provider.tsx`
- Create: `apps/web/__tests__/app/page.test.tsx`

**Interfaces:**

- Produces: `/` renders an `h1` "AltShelf", a tagline, and a `Button` "Get".

- [ ] **Step 1: The failing page test**

`apps/web/__tests__/app/page.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import Page from '@/app/page'

it('renders the shelf name and one Get button', () => {
  render(<Page />)
  expect(screen.getByRole('heading', { level: 1, name: 'AltShelf' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Get' })).toBeInTheDocument()
})
```

Run: `pnpm --filter @altshelf/web test` Expected: FAIL — the template page has "Project ready!" and a button "Button".

- [ ] **Step 2: The page and the layout**

`apps/web/app/page.tsx`:

```tsx
import { Button } from '@altshelf/ui/components/button'

export default function Page() {
  return (
    <main className='flex min-h-svh flex-col items-center justify-center gap-3 p-6 text-center'>
      <h1 className='text-3xl font-semibold tracking-tight'>AltShelf</h1>
      <p className='text-muted-foreground'>Every AltStore source, on one shelf.</p>
      <Button className='mt-3'>Get</Button>
    </main>
  )
}
```

`apps/web/app/layout.tsx`:

```tsx
import type { Metadata } from 'next'

import '@altshelf/ui/styles/globals.css'

import { ThemeProvider } from '@/components/theme-provider'

export const metadata: Metadata = {
  title: { default: 'AltShelf', template: '%s · AltShelf' },
  description: 'Every AltStore source, on one shelf.'
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang='en' suppressHydrationWarning className='antialiased'>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
```

(`LayoutProps` is Next 16's generated helper; if `next typegen` has not produced it yet, run
`pnpm --filter @altshelf/web typecheck` once.)

`apps/web/components/theme-provider.tsx` — keep the template's provider but delete the `ThemeHotkey` component and its
call; the Settings sheet owns appearance later:

```tsx
'use client'

import { ThemeProvider as NextThemesProvider } from 'next-themes'
import type * as React from 'react'

export function ThemeProvider({ children, ...props }: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider attribute='class' defaultTheme='system' enableSystem disableTransitionOnChange {...props}>
      {children}
    </NextThemesProvider>
  )
}
```

- [ ] **Step 3: System font stack in the stylesheet**

In `packages/ui/src/styles/globals.css`, inside `@theme inline`, replace the two font lines with literal stacks
(`@theme inline` resolves at parse time, so a `var()` here would resolve to nothing):

```css
--font-sans: system-ui, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Helvetica, Arial, sans-serif;
--font-heading: system-ui, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Helvetica, Arial, sans-serif;
--font-mono: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
```

and add a `@source` line for the stories directory that Task 9 creates:

```css
@source "../../stories/**/*.{ts,tsx}";
```

- [ ] **Step 4: `next.config.ts`**

```ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  cacheComponents: true,
  reactCompiler: true,
  transpilePackages: ['@altshelf/ui'],
  images: {
    // Icons and screenshots come from hundreds of source hosts; the optimizer is the cache that shields them.
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
    minimumCacheTTL: 60 * 60 * 24 * 30
  }
}

export default nextConfig
```

- [ ] **Step 5: Test, typecheck, build**

```bash
pnpm --filter @altshelf/web test && pnpm --filter @altshelf/web typecheck && pnpm --filter @altshelf/web build
```

Expected: 2 tests pass; typecheck clean; `next build` lists `/` as static (`○`) and finishes.

- [ ] **Step 6: Commit**

```bash
git add -A && git -c commit.gpgsign=false commit -m "feat(web): empty shell on system fonts with cache components, the React compiler and one Luma button"
```

---

### Task 8: Hugeicons in the UI package, `cva` re-exported

**Files:**

- Modify: `packages/ui/components.json`, `apps/web/components.json`, `packages/ui/src/lib/utils.ts`
- Create: `packages/ui/src/components/icon.tsx`, `packages/ui/__tests__/components/icon.test.tsx`

**Interfaces:**

- Produces: `@altshelf/ui/components/icon` exporting `Icon({ icon, size?, className? })` wrapping `HugeiconsIcon`;
  `@altshelf/ui/lib/utils` exporting `cn`, `cva`, `VariantProps`.

- [ ] **Step 1: Switch the icon library in both `components.json`**

Set `"iconLibrary": "hugeicons"` in `packages/ui/components.json` and `apps/web/components.json`. Confirm no file
imports `lucide-react`: `grep -r lucide apps packages --include=*.tsx --include=*.ts` returns nothing (the Luma button
has no icon import).

- [ ] **Step 2: The failing icon test**

`packages/ui/__tests__/components/icon.test.tsx`:

```tsx
import { Search01Icon } from '@hugeicons/core-free-icons'
import { render } from '@testing-library/react'
import { expect, it } from 'vitest'

import { Icon } from '@altshelf/ui/components/icon'

it('renders a Hugeicon as an inline svg at the requested size', () => {
  const { container } = render(<Icon icon={Search01Icon} size={18} />)
  const svg = container.querySelector('svg')
  expect(svg).not.toBeNull()
  expect(svg?.getAttribute('width')).toBe('18')
  expect(svg?.getAttribute('aria-hidden')).toBe('true')
})
```

Run: `pnpm --filter @altshelf/ui test` Expected: FAIL — `@altshelf/ui/components/icon` does not exist.

- [ ] **Step 3: The icon wrapper and the utils re-export**

`packages/ui/src/components/icon.tsx`:

```tsx
import type { IconSvgElement } from '@hugeicons/react'
import { HugeiconsIcon } from '@hugeicons/react'

import { cn } from '@altshelf/ui/lib/utils'

interface IconProps {
  icon: IconSvgElement
  size?: number
  strokeWidth?: number
  className?: string
}

/** Every icon on AltShelf is a Hugeicon; decorative by default, so label the control, not the glyph. */
export function Icon({ icon, size = 20, strokeWidth = 1.5, className }: IconProps) {
  return (
    <HugeiconsIcon
      icon={icon}
      size={size}
      strokeWidth={strokeWidth}
      aria-hidden='true'
      className={cn('shrink-0', className)}
    />
  )
}
```

`packages/ui/src/lib/utils.ts`:

```ts
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

// Re-exported so consumers define variant maps without their own dependency on class-variance-authority.
export { cva, type VariantProps } from 'class-variance-authority'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

- [ ] **Step 4: Run the tests to see them pass**

```bash
pnpm --filter @altshelf/ui test && pnpm lint:check
```

Expected: 1 passed; no lint errors (the `no-lucide` rule is satisfied).

- [ ] **Step 5: Record the shadcn baseline**

```bash
cd packages/ui && pnpm exec shadcn info > .shadcn-baseline.json 2>/dev/null || pnpm exec shadcn info > .shadcn-baseline.txt; cd ../..
```

Expected: a committed snapshot of the installed components and their registry versions. It is refreshed by hand whenever
a component is added, removed or upgraded, and `pnpm ui:diff <name>` shows drift against the registry; every intentional
deviation goes into `docs/ui-drift/` (M1b).

- [ ] **Step 6: Commit**

```bash
git add -A && git -c commit.gpgsign=false commit -m "feat(ui): Hugeicons with an Icon wrapper, cva re-exported from utils, shadcn baseline recorded"
```

---

### Task 9: Storybook host in the web app, stories in the UI package

**Files:**

- Create: `apps/web/.storybook/main.ts`, `apps/web/.storybook/preview.tsx`, `apps/web/.storybook/vitest.setup.ts`,
  `packages/ui/stories/button.stories.tsx`
- Modify: `apps/web/vitest.config.mts`, `apps/web/package.json`

**Interfaces:**

- Produces: `pnpm storybook` serves stories from `packages/ui/stories/**/*.stories.tsx`;
  `pnpm --filter @altshelf/web test:stories` runs every story as a test in Chromium.

- [ ] **Step 1: The story**

`packages/ui/stories/button.stories.tsx`:

```tsx
import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Button } from '@altshelf/ui/components/button'

const meta = {
  title: 'UI/Button',
  component: Button,
  args: { children: 'Get' },
  argTypes: {
    variant: { control: 'select', options: ['default', 'outline', 'secondary', 'ghost', 'destructive', 'link'] },
    size: { control: 'select', options: ['xs', 'sm', 'default', 'lg'] }
  }
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Outline: Story = { args: { variant: 'outline' } }
export const Small: Story = { args: { size: 'sm' } }
```

(A stories file is not a barrel: it exports named stories of one component, and the linter's threshold applies to
re-exports only.)

Add `"@storybook/nextjs-vite": "catalog:"` to `packages/ui` devDependencies for the types.

- [ ] **Step 2: Storybook configuration**

`apps/web/.storybook/main.ts`:

```ts
import type { StorybookConfig } from '@storybook/nextjs-vite'

const config: StorybookConfig = {
  framework: '@storybook/nextjs-vite',
  stories: ['../../../packages/ui/stories/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-themes', '@storybook/addon-vitest'],
  staticDirs: ['../public']
}

export default config
```

`apps/web/.storybook/preview.tsx`:

```tsx
import type { Preview } from '@storybook/nextjs-vite'
import { withThemeByClassName } from '@storybook/addon-themes'

import '@altshelf/ui/styles/globals.css'

const preview: Preview = {
  parameters: {
    layout: 'centered',
    a11y: { test: 'error' }
  },
  decorators: [withThemeByClassName({ themes: { light: '', dark: 'dark' }, defaultTheme: 'light' })]
}

export default preview
```

`apps/web/.storybook/vitest.setup.ts`:

```ts
import * as a11yAnnotations from '@storybook/addon-a11y/preview'
import { setProjectAnnotations } from '@storybook/nextjs-vite'
import { beforeAll } from 'vitest'

import * as previewAnnotations from './preview'

const project = setProjectAnnotations([a11yAnnotations, previewAnnotations])

beforeAll(project.beforeAll)
```

`apps/web/vitest.config.mts` (replace):

```ts
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import react from '@vitejs/plugin-react'
import { playwright } from '@vitest/browser-playwright'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

import { jsdomProject } from '@altshelf/vitest-config/jsdom'

const root = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        plugins: [react()],
        resolve: { alias: { '@': root } },
        test: { ...jsdomProject(), name: 'unit' }
      },
      {
        extends: true,
        plugins: [storybookTest({ configDir: path.join(root, '.storybook') })],
        test: {
          name: 'storybook',
          browser: { enabled: true, headless: true, provider: playwright(), instances: [{ browser: 'chromium' }] },
          setupFiles: ['.storybook/vitest.setup.ts']
        }
      }
    ]
  }
})
```

- [ ] **Step 3: Install browsers, run the stories as tests, build Storybook**

```bash
pnpm exec playwright install chromium
pnpm --filter @altshelf/web test:stories
pnpm --filter @altshelf/web build-storybook
```

Expected: 3 story tests pass with no accessibility violations; `storybook-static/` is produced. If
`@storybook/addon-vitest` asks for a different setup shape, follow its printed instructions and keep the projects named
`unit` and `storybook`.

- [ ] **Step 4: Commit**

```bash
git add -A && git -c commit.gpgsign=false commit -m "feat(ui): storybook 10 hosted in web, stories in the ui package, run as tests with a11y"
```

---

### Task 10: Playwright smoke test at eight widths in both schemes

**Files:**

- Create: `apps/web/playwright.config.ts`, `apps/web/__e2e-tests__/home.spec.ts`

**Interfaces:**

- Produces: `pnpm e2e` builds nothing itself; it expects `next build` to have run, starts `next start` on port 3100, and
  runs Chromium and WebKit.

- [ ] **Step 1: The config**

`apps/web/playwright.config.ts`:

```ts
import { defineConfig, devices } from '@playwright/test'

const port = 3100

export default defineConfig({
  testDir: './__e2e-tests__',
  snapshotDir: './__e2e-tests-snapshots__',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Spread rather than `workers: … : undefined`: `exactOptionalPropertyTypes` rejects undefined for an optional key.
  ...(process.env.CI ? { workers: 2 } : {}),
  reporter: [['list'], ['html', { outputFolder: '../../test-artifacts/web', open: 'never' }]],
  outputDir: '../../test-results/web',
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  webServer: {
    command: `pnpm exec next start -p ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } }
  ]
})
```

- [ ] **Step 2: The smoke test**

`apps/web/__e2e-tests__/home.spec.ts`:

```ts
import { expect, test } from '@playwright/test'

const widths = [320, 360, 375, 430, 768, 1024, 1280, 1920]
const schemes = ['light', 'dark'] as const

for (const scheme of schemes) {
  for (const width of widths) {
    test(`home renders without horizontal overflow at ${width}px in ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      await expect(page.getByRole('heading', { level: 1, name: 'AltShelf' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Get' })).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow).toBeLessThanOrEqual(0)
    })
  }
}
```

- [ ] **Step 3: Run it**

```bash
pnpm exec playwright install --with-deps chromium webkit
pnpm --filter @altshelf/web build && pnpm e2e
```

Expected: 32 tests pass (16 per browser). The HTML report lands in `test-artifacts/web/`, which is gitignored.

- [ ] **Step 4: Commit**

```bash
git add -A && git -c commit.gpgsign=false commit -m "test(web): playwright smoke on chromium and webkit at eight widths in both schemes"
```

---

### Task 11: lefthook, commitlint, changesets

**Files:**

- Create: `lefthook.yml`, `commitlint.config.mjs`, `.changeset/config.json`, `.changeset/README.md`
- Modify: `pnpm-workspace.yaml`, `package.json`, `.gitignore`

**Interfaces:**

- Produces: git hooks installed by `pnpm install` (through `prepare`); `pnpm changeset` works; CI gate
  `pnpm changeset status --since=origin/main`.

**Why lefthook and not husky:** one YAML instead of a hook file per event plus a separate lint-staged config, jobs run
in parallel, and its staged-file globs do not stash unstaged changes — lint-staged's stashing is structurally
incompatible with merge commits and forces an explicit merge special case in the hook. Task 2 landed husky and
lint-staged under a controller ruling that has since been reversed: `lefthook install --force` installs into whatever
hooks path is configured without touching git config, and it backs an existing foreign hook up to `<hook>.old` (both
verified 2026-09-03). Step 1 below undoes that ruling.

- [ ] **Step 1: Put lefthook back in place of husky and lint-staged**

In `pnpm-workspace.yaml`: replace the catalog entries `husky: 9.1.7` and `lint-staged: 17.4.1` with `lefthook: 2.1.12`,
and add to `allowBuilds`:

```yaml
lefthook: true # installs git hooks on postinstall
```

In the root `package.json`: replace the `husky` and `lint-staged` devDependencies with `"lefthook": "catalog:"`, and
change the script to:

```json
"prepare": "lefthook install --force"
```

`--force` is not a machine-specific workaround: it is what makes the hooks install for any contributor who has
`core.hooksPath` configured (lefthook otherwise refuses, and its only other escape hatch unsets the setting globally).
Without a custom hooks path it installs into `.git/hooks` exactly as it would have anyway.

Append to `.gitignore`:

```
# lefthook installs here when a contributor has core.hooksPath set
.githooks/
```

Then `git config --local --unset core.hooksPath` if it is still set from Task 2's ruling, and `pnpm install`.

- [ ] **Step 2: Hooks**

`lefthook.yml`:

```yaml
# Staged-file hooks run oxlint (safe fixes only) then oxfmt, in order, so they never race on the same file.
pre-commit:
  jobs:
    - name: lint
      glob: '*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}'
      run: pnpm exec oxlint --fix --no-error-on-unmatched-pattern {staged_files}
      stage_fixed: true
    - name: format
      glob: '*.{js,jsx,ts,tsx,mjs,cjs,mts,cts,json,jsonc,md,mdx,css,yml,yaml}'
      run: pnpm exec oxfmt --no-error-on-unmatched-pattern {staged_files}
      stage_fixed: true

commit-msg:
  jobs:
    - name: commitlint
      run: pnpm exec commitlint --edit {1}

# Unit tests stay in CI: full suites in a hook time out under local load and block unrelated commits.
pre-push:
  jobs:
    - name: typecheck
      run: pnpm turbo run typecheck --affected
```

Only safe fixes are ever applied automatically: never `--fix-suggestions`, which can delete code.

`commitlint.config.mjs`:

```js
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      2,
      'always',
      ['web', 'ui', 'core', 'db', 'indexer', 'registry', 'cli', 'stix', 'docs', 'ci', 'lint', 'deps', 'release', 'repo']
    ],
    'body-max-line-length': [0]
  }
}
```

- [ ] **Step 3: Changesets**

```bash
pnpm exec changeset init
```

Then replace `.changeset/config.json`:

```json
{
  "$schema": "https://unpkg.com/@changesets/config@3.0.1/schema.json",
  "changelog": ["@changesets/changelog-github", { "repo": "STiXzoOR/altshelf" }],
  "commit": false,
  "fixed": [],
  "linked": [],
  "access": "public",
  "baseBranch": "main",
  "updateInternalDependencies": "patch",
  "ignore": [],
  "privatePackages": { "version": false, "tag": false }
}
```

Keep the generated `.changeset/README.md`.

- [ ] **Step 4: Install the hooks and prove both gates**

```bash
pnpm install
```

Expected: the install ends with lefthook syncing the three hooks. Confirm the hook files exist where lefthook reported
installing them (`.git/hooks/` normally, `.githooks/` when a global hooks path is set).

```bash
git add -A && git -c commit.gpgsign=false commit -m "bad message"
```

Expected: the commit is rejected by commitlint (`subject may not be empty` / `type may not be empty`), after the
pre-commit jobs have run.

```bash
git -c commit.gpgsign=false commit -m "chore(repo): lefthook hooks, commitlint scopes, changesets for the published packages"
```

Expected: the commit succeeds.

---

### Task 12: knip, size-limit, Lighthouse budgets, Renovate, editor files

**Files:**

- Create: `knip.json`, `.size-limit.json`, `lighthouserc.json`, `budgets.json`, `renovate.json`, `.editorconfig`,
  `.vscode/settings.json`, `.vscode/extensions.json`, `.mcp.json`

- [ ] **Step 1: knip**

`knip.json`:

```json
{
  "$schema": "https://unpkg.com/knip@6/schema.json",
  "ignore": ["**/__e2e-tests-snapshots__/**", "lint/__tests__/fixtures/**"],
  "ignoreDependencies": [
    "oxlint-tsgolint",
    "eslint-plugin-simple-import-sort",
    "eslint-plugin-turbo",
    "babel-plugin-react-compiler",
    "@size-limit/file",
    "tw-animate-css",
    "@tailwindcss/postcss",
    "shadcn",
    "@storybook/react",
    "vite"
  ],
  "workspaces": {
    ".": { "entry": ["lint/altshelf-style.mjs", "commitlint.config.mjs"] },
    "apps/web": {
      "entry": [
        "app/**/*.{ts,tsx}",
        ".storybook/*.{ts,tsx}",
        "__e2e-tests__/**/*.ts",
        "playwright.config.ts",
        "vitest.config.mts"
      ]
    },
    "packages/ui": { "entry": ["src/**/*.{ts,tsx}", "stories/**/*.tsx", "vitest.config.mts"] },
    "tooling/vitest": { "entry": ["*.ts"] },
    "lint": { "entry": ["altshelf-style.mjs", "vitest.config.mts"] }
  }
}
```

Run `pnpm exec knip`. Expected: no unused files, exports or dependencies. Fix any it finds rather than ignoring them,
unless the dependency is consumed by a string reference (add it to `ignoreDependencies` with a comment in this file's
neighbour, `docs/patterns/testing.md`, in M1b).

- [ ] **Step 2: size-limit**

`.size-limit.json`:

```json
[
  {
    "name": "web: all client JavaScript, framework runtime included",
    "path": "apps/web/.next/static/chunks/**/*.js",
    "limit": "200 KB",
    "gzip": true
  }
]
```

Add `"size-limit": "size-limit"` to root scripts. Run `pnpm --filter @altshelf/web build && pnpm size-limit`. Expected:
about 181 kB gzipped, under the 200 KB guard. Turbopack emits flat content-hashed chunks with no route grouping, so no
committed glob separates app code from the framework runtime; this entry is a gross-regression guard on the whole
bundle, and the spec's 60 KB per-route budget excluding the framework is measured in milestone 5, when routes exist.

- [ ] **Step 3: Lighthouse budgets**

`budgets.json`:

```json
[
  {
    "path": "/*",
    "timings": [
      { "metric": "largest-contentful-paint", "budget": 2500 },
      { "metric": "cumulative-layout-shift", "budget": 0.1 },
      { "metric": "total-blocking-time", "budget": 200 }
    ],
    "resourceSizes": [
      { "resourceType": "image", "budget": 400 },
      { "resourceType": "script", "budget": 250 }
    ]
  }
]
```

`lighthouserc.json`:

```json
{
  "ci": {
    "collect": { "numberOfRuns": 3, "settings": { "preset": "mobile", "budgetsPath": "./budgets.json" } },
    "assert": {
      "assertions": {
        "performance-budget": "error",
        "timing-budget": "error",
        "categories:accessibility": ["error", { "minScore": 1 }]
      }
    },
    "upload": { "target": "temporary-public-storage" }
  }
}
```

The URLs are passed on the command line by the workflow in Task 14.

- [ ] **Step 4: Renovate and editor files**

`renovate.json`:

```json
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": ["config:recommended", ":semanticCommits", "schedule:weekly"],
  "rangeStrategy": "pin",
  "packageRules": [
    {
      "groupName": "next and react",
      "matchPackageNames": [
        "next",
        "react",
        "react-dom",
        "@types/react",
        "@types/react-dom",
        "babel-plugin-react-compiler"
      ]
    },
    {
      "groupName": "shadcn and base ui",
      "matchPackageNames": [
        "shadcn",
        "@base-ui/react",
        "tailwindcss",
        "@tailwindcss/postcss",
        "tw-animate-css",
        "@hugeicons/*"
      ]
    },
    { "groupName": "drizzle and neon", "matchPackageNames": ["drizzle-*", "@neondatabase/*", "@electric-sql/pglite"] },
    {
      "groupName": "tooling",
      "matchPackageNames": [
        "oxlint",
        "oxfmt",
        "oxlint-tsgolint",
        "turbo",
        "knip",
        "lefthook",
        "vitest",
        "@vitest/*",
        "@playwright/test",
        "storybook",
        "@storybook/*",
        "@commitlint/*",
        "@changesets/*",
        "size-limit",
        "@size-limit/*",
        "@lhci/cli"
      ]
    },
    { "matchDepTypes": ["devDependencies"], "matchUpdateTypes": ["patch"], "automerge": true }
  ],
  "lockFileMaintenance": { "enabled": true, "schedule": ["before 6am on monday"] }
}
```

`.editorconfig`:

```
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
indent_style = space
indent_size = 2
trim_trailing_whitespace = true

[*.md]
trim_trailing_whitespace = false
```

`.vscode/settings.json`:

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "oxc.oxc-vscode",
  "editor.codeActionsOnSave": { "source.fixAll.oxc": "explicit" },
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true,
  "tailwindCSS.experimental.classRegex": [
    ["cn\\(([^)]*)\\)", "'([^']*)'"],
    ["cva\\(([^)]*)\\)", "'([^']*)'"]
  ]
}
```

`.vscode/extensions.json`:

```json
{ "recommendations": ["oxc.oxc-vscode", "bradlc.vscode-tailwindcss", "ms-playwright.playwright", "vitest.explorer"] }
```

`.mcp.json`:

```json
{
  "mcpServers": {
    "next-devtools": { "command": "pnpm", "args": ["dlx", "next-devtools-mcp@latest"] },
    "shadcn": { "command": "pnpm", "args": ["dlx", "shadcn@latest", "mcp"] },
    "vercel": { "type": "http", "url": "https://mcp.vercel.com" }
  }
}
```

- [ ] **Step 5: Gate and commit**

```bash
pnpm check && pnpm exec knip && pnpm test
git add -A && git -c commit.gpgsign=false commit -m "chore(repo): knip, size-limit, lighthouse budgets, renovate, editor and mcp files"
```

---

### Task 13: Package skeletons with per-module exports

**Files:**

- Create for each of `core`, `db`, `indexer`, `registry`, `cli` under `packages/<name>/`: `package.json`,
  `tsconfig.json`, `vitest.config.mts`, `src/.gitkeep`, `__tests__/.gitkeep`

**Interfaces:**

- Produces: workspace packages `@altshelf/core` and `@altshelf/cli` (public, versioned by changesets), `@altshelf/db`,
  `@altshelf/indexer`, `@altshelf/registry` (private); each with `"exports": { "./*": "./src/*.ts" }` until modules
  exist.

- [ ] **Step 1: Write the five packages**

`packages/core/package.json` (public):

```json
{
  "name": "@altshelf/core",
  "version": "0.0.0",
  "description": "The AltStore source format: tolerant parser, schemas, validator, kinds and deep links.",
  "license": "MIT",
  "type": "module",
  "sideEffects": false,
  "files": ["dist"],
  "exports": { "./*": "./src/*.ts" },
  "publishConfig": { "access": "public", "exports": { "./*": { "types": "./dist/*.d.ts", "default": "./dist/*.js" } } },
  "scripts": {
    "typecheck": "tsc --pretty --noEmit",
    "test": "vitest run"
  },
  "devDependencies": {
    "@altshelf/typescript-config": "workspace:*",
    "@altshelf/vitest-config": "workspace:*",
    "@types/node": "catalog:",
    "typescript": "catalog:",
    "vitest": "catalog:"
  }
}
```

Add `json5: 2.2.3` to the catalog.

`packages/cli/package.json` (public):

```json
{
  "name": "@altshelf/cli",
  "version": "0.0.0",
  "description": "Maintainer commands for AltStore sources and the AltShelf registry.",
  "license": "MIT",
  "type": "module",
  "sideEffects": false,
  "files": ["dist"],
  "bin": { "altshelf": "./dist/bin.js" },
  "exports": { "./*": "./src/*.ts" },
  "publishConfig": { "access": "public", "exports": { "./*": { "types": "./dist/*.d.ts", "default": "./dist/*.js" } } },
  "scripts": { "typecheck": "tsc --pretty --noEmit", "test": "vitest run" },
  "devDependencies": {
    "@altshelf/typescript-config": "workspace:*",
    "@altshelf/vitest-config": "workspace:*",
    "@types/node": "catalog:",
    "typescript": "catalog:",
    "vitest": "catalog:"
  }
}
```

`packages/db/package.json` (private):

```json
{
  "name": "@altshelf/db",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "sideEffects": false,
  "exports": { "./*": "./src/*.ts" },
  "scripts": { "typecheck": "tsc --pretty --noEmit", "test": "vitest run" },
  "devDependencies": {
    "@altshelf/typescript-config": "workspace:*",
    "@altshelf/vitest-config": "workspace:*",
    "@types/node": "catalog:",
    "typescript": "catalog:",
    "vitest": "catalog:"
  }
}
```

`packages/indexer/package.json` (private):

```json
{
  "name": "@altshelf/indexer",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "sideEffects": false,
  "exports": { "./*": "./src/*.ts" },
  "scripts": { "typecheck": "tsc --pretty --noEmit", "test": "vitest run" },
  "devDependencies": {
    "@altshelf/typescript-config": "workspace:*",
    "@altshelf/vitest-config": "workspace:*",
    "@types/node": "catalog:",
    "typescript": "catalog:",
    "vitest": "catalog:"
  }
}
```

`packages/registry/package.json` (private):

```json
{
  "name": "@altshelf/registry",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "sideEffects": false,
  "exports": { "./*": "./src/*.ts" },
  "scripts": { "typecheck": "tsc --pretty --noEmit", "test": "vitest run" },
  "devDependencies": {
    "@altshelf/typescript-config": "workspace:*",
    "@altshelf/vitest-config": "workspace:*",
    "@types/node": "catalog:",
    "typescript": "catalog:",
    "vitest": "catalog:"
  }
}
```

Each `tsconfig.json`:

```json
{ "extends": "@altshelf/typescript-config/node.json", "include": ["src", "__tests__", "vitest.config.mts"] }
```

Each `vitest.config.mts`:

```ts
import { defineConfig } from 'vitest/config'

import { nodeProject } from '@altshelf/vitest-config/node'

export default defineConfig({ test: nodeProject() })
```

A skeleton declares nothing it does not yet import: no runtime `dependencies`, no `build` script and no
`tsdown.config.ts`, because knip reports an unused dependency and tsdown hard-errors on an empty source glob. Milestone
2 adds the build wiring and the dependencies alongside the first source file. Kept now: `files`, `publishConfig` and the
`exports` map, which are what make the two public packages publishable later. For reference, the build config milestone
2 will add is:

```ts
import { defineConfig } from 'tsdown'

export default defineConfig({ entry: ['src/**/*.ts'], format: 'esm', dts: true, clean: true, unbundle: true })
```

- [ ] **Step 2: Install, gate, and prove the changeset rule**

```bash
pnpm install && pnpm check && pnpm test && pnpm exec knip && pnpm turbo run build
pnpm changeset status --since=HEAD~1
```

Expected: gate green (packages with no tests pass with no tests). `changeset status` reports that `@altshelf/core` and
`@altshelf/cli` changed without a changeset and exits non-zero. Then:

```bash
pnpm changeset add --empty
```

creates an empty changeset; `pnpm changeset status --since=HEAD~1` now exits 0.

- [ ] **Step 3: Commit**

```bash
git add -A && git -c commit.gpgsign=false commit -m "chore(core): package skeletons for core, cli, db, indexer and registry with per-module exports"
```

---

### Task 14: GitHub Actions

**Files:**

- Create: `.github/workflows/ci.yml`, `.github/workflows/e2e.yml`, `.github/workflows/lighthouse.yml`,
  `.github/workflows/release.yml`, `.github/CODEOWNERS`

- [ ] **Step 1: `ci.yml`**

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    env:
      TURBO_TOKEN: ${{ secrets.TURBO_TOKEN }}
      TURBO_TEAM: ${{ vars.TURBO_TEAM }}
    steps:
      - uses: actions/checkout@v7
        with: { fetch-depth: 0 }
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v7
        with: { node-version-file: .node-version, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint:check
      - run: pnpm format:check
      - run: pnpm turbo run typecheck test build build-storybook --affected
      - run: pnpm exec knip
      - run: pnpm changeset status --since=origin/main
        if: github.event_name == 'pull_request'
      - run: pnpm size-limit
      - uses: actions/upload-artifact@v6
        with: { name: storybook, path: apps/web/storybook-static, if-no-files-found: ignore }
```

- [ ] **Step 2: `e2e.yml`**

```yaml
name: E2E
on:
  pull_request:
  push:
    branches: [main]
concurrency:
  group: e2e-${{ github.ref }}
  cancel-in-progress: true
permissions:
  contents: read
jobs:
  playwright:
    runs-on: ubuntu-latest
    env:
      CI: true
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v7
        with: { node-version-file: .node-version, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm exec playwright install --with-deps chromium webkit
      - run: pnpm turbo run build --filter=@altshelf/web
      - run: pnpm e2e
      - uses: actions/upload-artifact@v6
        if: always()
        with: { name: playwright-report, path: test-artifacts/web, if-no-files-found: ignore }
```

- [ ] **Step 3: `lighthouse.yml`**

```yaml
name: Lighthouse
on:
  deployment_status:
permissions:
  contents: read
jobs:
  lhci:
    if:
      github.event.deployment_status.state == 'success' && contains(github.event.deployment_status.environment,
      'Preview')
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v7
        with: { node-version-file: .node-version, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - name: Lighthouse CI against the preview
        env:
          URL: ${{ github.event.deployment_status.environment_url }}
        run: pnpm dlx @lhci/cli@0.15.1 autorun --collect.url="$URL/"
```

Milestone 5 adds `/apps`, an app page and a source page to the URL list.

- [ ] **Step 4: `release.yml`**

```yaml
name: Release
on:
  push:
    branches: [main]
concurrency: release
permissions:
  contents: write
  pull-requests: write
  id-token: write
jobs:
  changesets:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with: { fetch-depth: 0 }
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v7
        with: { node-version-file: .node-version, cache: pnpm, registry-url: https://registry.npmjs.org }
      - run: pnpm install --frozen-lockfile
      - uses: changesets/action@v1
        with:
          version: pnpm changeset version
          publish: pnpm changeset publish
          commit: 'chore(release): version packages'
          title: 'chore(release): version packages'
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          NPM_TOKEN: ${{ secrets.NPM_TOKEN }}
          NPM_CONFIG_PROVENANCE: true
```

- [ ] **Step 5: `CODEOWNERS`**

```
* @STiXzoOR
```

- [ ] **Step 6: Commit**

```bash
git add -A && git -c commit.gpgsign=false commit -m "ci: check, e2e, lighthouse on previews, and changesets release workflows"
```

---

### Task 15: Publish the repository and deploy the shell

**Files:**

- Create: `apps/web/vercel.json`

- [ ] **Step 1: `apps/web/vercel.json`**

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "nextjs",
  "installCommand": "pnpm install --frozen-lockfile",
  "buildCommand": "pnpm turbo run build --filter=@altshelf/web"
}
```

Commit:
`git add -A && git -c commit.gpgsign=false commit -m "chore(ci): vercel builds the web app through turbo from the monorepo root"`.

- [ ] **Step 2: Final leak check, then create the public repository and push**

```bash
git grep -n -I -E '/Users/|~/|/private/tmp|Vault|Work/' -- ':!pnpm-lock.yaml' && echo "LEAK — fix before pushing" || echo "clean"
gh repo create STiXzoOR/altshelf --public --description "Every AltStore source, on one shelf." --source . --remote origin --push
```

Expected: "clean", then the repository exists and `main` is pushed. Watch the first runs: `gh run list --limit 5` shows
CI and E2E; `gh run watch` until green. Fix and push if red.

Then set the merge policy and protect `main` (squash only, linear history, required checks):

```bash
gh repo edit STiXzoOR/altshelf --enable-squash-merge --enable-merge-commit=false --enable-rebase-merge=false --delete-branch-on-merge --enable-auto-merge
gh api -X PUT repos/STiXzoOR/altshelf/branches/main/protection \
  -F required_status_checks[strict]=true -f 'required_status_checks[contexts][]=check' -f 'required_status_checks[contexts][]=playwright' \
  -F enforce_admins=false -F required_pull_request_reviews=null -F restrictions=null -F required_linear_history=true -F allow_force_pushes=false
```

Expected: both commands exit 0; a direct push of an unchecked commit to `main` is refused from now on, so later tasks
work on branches and merge through pull requests.

- [ ] **Step 3: Vercel project with the Git integration**

Create the project `altshelf` connected to `STiXzoOR/altshelf` with framework Next.js and **Root Directory `apps/web`**
(Vercel dashboard → Add New → Project → import the repository → set Root Directory, or the Vercel MCP
`create_git_project` with the same settings). Then link locally so `vercel env pull` works later:

```bash
cd apps/web && vercel link --yes --project altshelf && cd ../..
```

Expected: the first production deployment succeeds and the URL renders the shell. Open a throwaway branch, push a
one-line README change, and confirm a preview URL appears on the pull request and the Lighthouse workflow runs against
it. Close the pull request without merging.

- [ ] **Step 4: Domain**

```bash
vercel domains add altshelf.app altshelf
vercel domains add www.altshelf.app altshelf
```

Expected: `altshelf.app` becomes the production domain; `www` redirects to it (set the redirect in the project's Domains
settings if the CLI does not offer it). `curl -sI https://altshelf.app | head -1` returns `200`.

- [ ] **Step 5: What only the maintainer can do next**

Record these in the pull request or the final message; none blocks the milestone's acceptance:

1. `pnpm dlx turbo login && pnpm dlx turbo link` once, then add `TURBO_TOKEN` (secret) and `TURBO_TEAM` (variable) to
   the GitHub repository so CI uses the remote cache.
2. Add `NPM_TOKEN` (an npm automation token for the `@altshelf` scope) to the repository secrets for the release
   workflow.
3. Provision Neon through the Vercel Marketplace on the `altshelf` project (milestone 3 needs `DATABASE_URL`).
4. Create the GitHub App "AltShelf Bot" with `contents: write` and `pull_requests: write` on this repository, install
   it, and store its id, installation id and private key in Vercel's environment (milestone 6).

---

## Acceptance for M1a

- `pnpm check`, `pnpm test`, `pnpm --filter @altshelf/web test:stories`, `pnpm e2e`, `pnpm exec knip`, `pnpm size-limit`
  all green locally.
- CI and E2E workflows green on `main`; Lighthouse ran on a preview.
- The production URL renders the shell with one Luma button on system fonts, in light and dark.
- `apps/web/__tests__/conventions/no-index-files.test.ts` and `lint/__tests__/altshelf-style.test.ts` pass.
- A change to `packages/core` without a changeset fails `changeset status`.
