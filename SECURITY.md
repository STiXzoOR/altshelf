# Security

## Reporting a vulnerability

Email **security@altshelf.app**. Do not open a public issue for a security problem.

Include what you found, how to reproduce it, and what an attacker could do with it. A proof of concept helps; a working
exploit is not required and you should not run one against production beyond what is needed to confirm the issue.

- We aim to acknowledge a report within 3 working days.
- We aim to have an assessment and a plan within 14 days.
- We will tell you when a fix ships, and credit you unless you would rather we did not.

Please give us a reasonable chance to fix an issue before disclosing it publicly.

### In scope

- The site at `altshelf.app` and its API route handlers.
- The packages `@altshelf/core` and `@altshelf/cli`, in this repository. Neither is on npm yet.
- The indexer's feed fetcher — in particular anything that lets a source's URL reach a network location it should not,
  exceed the body or redirect caps, or escape the timeout.
- Anything that lets text submitted by a visitor, or written in a feed, alter the structure of a pull request body or an
  issue.
- The workflows in `.github/workflows`, which index the feeds and deploy the site: anything that lets a stranger start
  one with its permissions, or that lets a feed reach further than its own source.

### Out of scope

- Sources and the files they link to. AltShelf hosts no application binaries and serves no downloads; every download
  link points at a third party. A malicious file behind a third-party link is a takedown matter, below, not a
  vulnerability in AltShelf.
- Reports from automated scanners with no demonstrated impact.
- Advisories against transitive development dependencies with no runtime path — those are tracked in
  `docs/security/pnpm-audit-notes.md`.
- Denial of service through sheer volume against our hosting provider.

## Takedown

**AltShelf hosts nothing.** It is a directory: it stores a feed URL, a reviewer's assessment of it, and a parsed copy of
what that feed says about itself. Applications are hosted and served by the third parties who publish those feeds.

We list sources we do not endorse, including ones carrying modified applications, because the position of this project
is that a person is better served by an honest label than by an omission. Labels are not a defence against a legitimate
removal request, and we act on them.

### Requesting removal

Email **security@altshelf.app** with:

1. The AltShelf URL of the source or app page in question.
2. Who you are and what right you are asserting — the rights holder, an authorised agent, or the source's own maintainer
   asking to be delisted.
3. What specifically should be removed: an entire source, or a particular app within it.

A source's own maintainer asking to be delisted needs nothing more than proof they control the feed; we will act on that
quickly and without argument.

For a rights-holder complaint, tell us which work is infringed and where the infringing material is. We will remove the
listing while we look at it rather than after.

### What removal does

A removed source is set to `blocked` in the registry, with the reason and the date recorded, and disappears from the
site on the next deployment — typically within minutes. The record of why it was blocked stays, which is also what stops
the discovery crawler proposing it again.

We do not remove the third party's files, because we never had them. If the material needs to come down at the source,
the host is who you need.

### Reporting without email

Anyone can use the "Report a source or app" issue form, or the Report link on any source or app page, which prefills it.
That route is public; use email if the matter is not.
