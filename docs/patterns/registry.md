# Registry

Read this before adding, editing or reviewing a source entry. The contract is spec section 5.

## One file per source, named by its slug

The slug is the public path segment of the source's page, so it is a URL and is permanent. It is lowercase, digits and
hyphens only.

### GOOD

```json
{
  "slug": "utm",
  "url": "https://alt.getutm.app",
  "trust": "developer",
  "flags": [],
  "origins": ["altstore-classic-trusted"],
  "added": "2026-09-02",
  "addedBy": "seed",
  "blocked": false
}
```

### BAD

```json
{ "slug": "UTM_Official", "url": "http://alt.getutm.app", "trust": "trusted" }
```

Three faults: the slug is not `[a-z0-9-]`, the URL is not HTTPS, and `trusted` is not one of the four trust values.

## Trust is assigned by a reviewer, never by the feed

A feed describing itself as official is a claim, not evidence. Submissions and crawler proposals arrive as `unverified`
and stay there until a human decides otherwise. The same goes for a feed's own `nsfw` field: it is recorded in the pull
request as a hint and never becomes the flag.

### GOOD

```json
{ "trust": "unverified", "origins": ["submission"] }
```

### BAD

```json
{ "trust": "official", "origins": ["submission"] }
```

## Review checklist

Before merging a source entry:

1. The feed fetches over HTTPS and parses — run the lint with fetching enabled.
2. The normalised id, the slug and the URL are each unique across the folder.
3. `trust` reflects who actually publishes it, not who the feed says publishes it.
4. `flags` cover what the feed contains: `nsfw`, `tweaked` for modified or cracked apps, `jailbreak` for jailbreak
   tools. Under-flagging is the failure that matters — the notice dialog is what a visitor gets instead of a surprise.
5. `origins` records how it was found, which is provenance and not endorsement.
6. If it is being refused, add it to the declined list with a reason so the crawler stops proposing it.

## Suggested flags

The daily health job keeps an issue called "Flags to review". It lists the sources whose flags look incomplete, with the
evidence for each:

- `nsfw`, when the feed declares it and the entry does not have it. The site already labels and blurs that source's
  apps, because caution may follow a publisher's own word.
- `tweaked`, when a source that is not `official` or `developer` carries three or more App Store apps under a developer
  name that is not the App Store's. Two names are one developer's when either contains the other as whole words, without
  case, punctuation or a company ending such as Inc or GmbH. They have to be the same when the feed's says the app was
  changed ("modded", "cracked" and the like) or when either is under three characters. An app whose bundle identifier
  has the developer's name in its first two segments is that developer's own.

A suggestion is evidence and not a decision. Nothing adds the flag by itself (ADR 0001): look at the source, then open a
pull request that adds the flag to its entry. The row goes when the next index run has read the merged entry. A
suggestion you disagree with stays on the list, because the issue is written again every day.

### GOOD

```json
{ "slug": "example", "flags": ["tweaked"] }
```

Added by a reviewer who opened the source and saw modified copies of App Store apps.

### BAD

```json
{ "slug": "example", "flags": ["nsfw", "tweaked", "jailbreak"] }
```

Every flag added to clear the row, when the evidence was for one.

## Removing a source is a flag, not a deletion

`blocked: true` with a reason and a date removes it from the site on the next deploy while keeping the record of why.
Deleting the file loses the reasoning and lets the crawler re-propose the source next week.

### GOOD

```json
{ "blocked": true, "blockedReason": "upstream requested removal", "blockedAt": "2026-09-02" }
```

### BAD

```text
git rm packages/registry/registry/sources/example.json
```

## The image hosts, after a large source

Artwork is resized only from the fifty hosts in `apps/web/lib/image-hosts.ts`. From any other host it goes to a phone at
full size, and it is a letter on a share card. The list is ranked by the catalogue's own artwork, which is not in this
repository, so no test can say that it is out of date. Run it again:

- when a source with more than a hundred apps has been added or removed and the next index run has read it;
- when a publisher with that many moves their pictures;
- before a release, if neither has happened since the last one.

```sh
ALTSHELF_SNAPSHOT=/absolute/path/catalogue.db pnpm --filter @altshelf/indexer snapshot:pull
ALTSHELF_SNAPSHOT=/absolute/path/catalogue.db pnpm --filter @altshelf/web images:sync
```

It prints how much of the icons, screenshots, source artwork and news pictures the new list covers. Read what it added
before committing it. A host that keeps files for anybody is accepted, for the reason in the file's own comment. A host
that fetches any address it is given is not, and neither is a domain on which anybody can run a server, because each
lets anybody send any picture through AltShelf: add it to `OPEN_PROXIES` or `STRANGERS_SERVERS` in
`apps/web/scripts/sync-image-hosts.ts` and run it again.

## Correcting an app's category

Most feeds never say what category an app is, so the index run decides one for every app (redesign spec §7.8). When it
decides wrongly, add the app's bundle ID and its category to `packages/registry/registry/categories.json`. The override
beats everything else, including the feed. Use one of the eight documented categories, and keep the file sorted by
bundle ID, which the lint checks.

### GOOD

```json
{ "com.example.notes": "utilities", "com.example.pinball": "games" }
```

### BAD

```json
{ "com.example.pinball": "emulators", "com.example.notes": "utilities" }
```

`emulators` is not a category, and the two are out of order.

Whether a game is an emulator is a separate question, because Games has a shelf for them. The run looks for the word in
the name, the subtitle and the first sentence of the description. Correct it in
`packages/registry/registry/emulators.json`, with `true` for an emulator it missed and `false` for a game it took for
one.
