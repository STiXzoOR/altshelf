# pnpm audit notes

`pnpm audit` runs in CI as an informational step: it reports, it does not fail the build. This file is where its output
is accounted for, so that "we know about it" is a written statement rather than a memory.

The rule: an advisory is recorded here with a reason, or it is fixed. It is never suppressed silently, and it is never
left unexplained on the assumption that someone else looked at it.

## Standing position, 2026-09-03

`pnpm audit` reports 18 advisories: 12 high, 5 moderate, 1 low. Every one of them is a transitive dependency of the
build and test toolchain, and none is reachable from the deployed application, which at this milestone is a single
static page.

| Package           | Severity       | Reached through                            | Why it is accepted                                                                                             |
| ----------------- | -------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `brace-expansion` | high           | glob matching inside test and lint tooling | Denial of service through crafted glob patterns. The patterns come from our own configuration, not from input. |
| `browserslist`    | high           | the build's target resolution              | Unbounded memory growth and a crash on untrusted query strings. The query is `package.json`, written by us.    |
| `extract-zip`     | high           | Playwright's browser download              | Symlink path traversal in an archive. The archive is Playwright's own signed browser bundle.                   |
| `js-yaml`         | high, moderate | configuration loading in test tooling      | Quadratic CPU on hostile YAML. The YAML is this repository's own configuration.                                |
| `nanoid`          | high           | id generation in dev tooling               | Infinite loop on a negative or non-integer size. Sizes are constants in the tools that call it.                |
| `postcss`         | high, moderate | the CSS build                              | Path traversal through a source-map comment. Source maps come from our own stylesheets.                        |
| `tmp`             | high, low      | temporary files in test tooling            | Path traversal through an unsanitised prefix. Prefixes are literals in the tooling.                            |
| `qs`              | moderate       | query parsing in dev servers               | Denial of service and an array-limit bypass. Not on any production request path.                               |
| `uuid`            | moderate       | id generation in dev tooling               | Missing bounds check when a buffer is supplied. Our callers supply no buffer.                                  |

None of these packages is a direct dependency. Renovate opens updates as upstream releases fixes, and the pnpm cooldown
holds a new version back for a day before it can be installed.

## When this file needs updating

- A new advisory appears that is not in the table: add a row with the reason, or fix it.
- An advisory moves from a development dependency into a runtime path: that is not an accepted risk any more. Fix it or
  stop using the package.
- A row's reasoning stops being true — for example, a package that was only in tooling starts being bundled.

## What is not in scope here

This file is about dependency advisories. The application's own security rules — the fetcher's refusal of private
address ranges, the redirect and size caps, the Content Security Policy, the escaping of visitor text — are in the
spec's security section and are covered by tests, not by this document.
