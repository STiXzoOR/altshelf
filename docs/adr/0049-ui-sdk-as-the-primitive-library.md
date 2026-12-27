---
title: UI SDK as the primitive library, in place of Base UI
status: accepted
date: 2026-12-23
decision:
  Every unstyled primitive comes from UI SDK (`@ui-sdk/react`). Base UI leaves the tree. Radix, `radix-ui`,
  `@radix-ui/*` and `vaul` stay banned.
spec: docs/specs/2026-09-02-altshelf-design.md#8-ui-package-altshelfui
---

## Context

ADR 0009 chose Base UI, because it is shadcn's direction. The redesign needs sheets that follow a finger, popovers that
become sheets on a phone, an autocomplete and a toast, all in the browser's top layer, where glass frosts what is really
behind it. UI SDK has each of them as one component with one `presentation` switch. The approved prototype was built on
it.

It is a beta: 0.1.0-beta.26 on this date, Apache-2.0. The same eleven parts, bundled whole and compressed, weigh 127 KB
in UI SDK and 102 KB in Base UI. The user was given both facts on 2026-12-23 and approved it.

## Decision

- `@ui-sdk/react` is pinned to an exact version in the catalog, and moves only in a commit of its own.
- shadcn stays the source of anatomy and of Luma's classes. A component keeps its shadcn name, its parts and its
  `data-slot`s, over a UI SDK primitive.
- Only `packages/ui` imports UI SDK. A consumer imports the component.
- The house lint rule that bans Radix bans `@base-ui/react` too, once the last import is gone.
- The JavaScript budget moves from 550 KB to 575 KB for this, dated 2026-12-23 in §7.10. Code that only a tap needs
  still loads on the tap.

## Consequences

- This supersedes ADR 0009. Its ban on Radix stands.
- `pnpm ui:add` still brings in a component on Base UI, which is then moved onto UI SDK before it is committed.
- A beta can break between versions. The exact pin, the component tests and the rule that only `packages/ui` imports it
  keep that to one package.
- UI SDK drives a sheet with `translate` and leaves a bottom margin out of its resting place, so a floating sheet is
  lifted with `transform`.

Amended 2026-12-27: UI SDK chooses. A dialog and a popover are given `presentation='auto'`, which is a sheet on a touch
screen up to 640 pixels wide, decided as it opens and kept until it has closed. What else is a phone here (redesign
§4.1), an iPhone on its side above all, is told `sheet`, because the pages are laid out for a phone there too. `auto` is
also what lets UI SDK fetch the sheet's code before the first tap.
