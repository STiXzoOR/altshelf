---
title: Storybook 10 hosted in the web app, stories in the UI package
status: accepted
date: 2026-09-02
decision: Storybook 10 runs in `apps/web`, and the stories it renders live in `packages/ui`.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

Stories belong beside the components they document, but Storybook needs the application’s bundler, Tailwind
configuration and font setup to render them the way the site does.

## Decision

Storybook 10 runs in `apps/web`, and the stories it renders live in `packages/ui`.

## Consequences

Stories are written where the component lives and rendered with the app’s real styling. They also do double duty:
`addon-vitest` runs them as tests and `addon-a11y` checks them, and the built Storybook is the visual-regression target
for Playwright.
