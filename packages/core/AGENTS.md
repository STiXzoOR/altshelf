# @altshelf/core

Extends the root `AGENTS.md`. Rules stated there are not repeated here.

## Identity

The feed format, published to npm. It parses any AltStore-format feed — in every variant the ecosystem actually
serves — into one canonical shape, and owns the schemas, the kind detection, the deep-link builders, the permission
dictionaries, the maintainer validator and the category normaliser. Its dependencies are `zod` and `json5` and nothing
else.

This package is **not** a fetcher: it never opens a socket. It takes bytes and a URL and returns a result. It is also
not where policy lives — trust, flags and blocking are the registry's, not the format's.

## Public surface

The `exports` map lists each module separately: parsing, schemas, source-id normalisation, kinds, deep links,
permissions, validation, categories and colours. The types inferred from its schemas are the types the rest of the
monorepo uses, so a change to a schema is a change to everything.

Source lands in milestone 2 (spec section 4), together with the fixture corpus of real captured feeds.

## When to use

Anything about what a feed means: a new variant, a new field, a warning code, a kind rule, a deep link, a validation
rule.

## Before building

Read spec section 4 and `docs/patterns/feeds.md`. Section 3 of the source-landscape research report catalogues the
variance the parser must tolerate and is the reason the corpus exists. This package is published, so a change needs a
changeset.

## Anti-patterns

- Throwing on a variant. Repair it and record a warning; throw only when the body is not a feed at all.
- Leaking a variant past the parser boundary — a conditional about a feed dialect anywhere else is a bug.
- Reusing or renumbering a warning code.
- Adding a runtime dependency. The two it has are the two it gets.
- A synthetic fixture where a captured one exists.
