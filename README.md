<img src="apps/web/app/icon.svg" alt="" width="80" height="80">

# AltShelf

AltShelf is a website that reads the public sources for AltStore, SideStore and other apps that install iPhone and iPad
apps from outside the App Store, and shows what is in them the way an app store does. It hosts no apps: every download
comes from the publisher, and AltShelf is not affiliated with AltStore, SideStore or any source it lists.

**[Open altshelf.app](https://altshelf.app)**

<p>
  <a href="https://altshelf.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/readme/today-desktop-dark.webp">
      <img src="docs/readme/today-desktop-light.webp" alt="Today on a desktop: a story about the video app PeerTube across the top, and under it a developer tool and three apps from AltStore, each with a Get button">
    </picture>
  </a>
</p>

<p>
  <a href="https://altshelf.app/apps/com.rileytestut.Delta">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/readme/app-desktop-dark.webp">
      <img src="docs/readme/app-desktop-light.webp" alt="The page of the emulator Delta on a desktop: its icon and Get on a purple header, then the source, the version, the size and its screenshots">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://altshelf.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/readme/today-iphone-dark.webp">
      <img src="docs/readme/today-iphone-light.webp" width="160" alt="Today on an iPhone, with a story about PeerTube and the tab bar at the bottom">
    </picture>
  </a>
  <a href="https://altshelf.app/apps/com.rileytestut.Clip">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/readme/app-iphone-dark.webp">
      <img src="docs/readme/app-iphone-light.webp" width="160" alt="The page of the clipboard manager Clip on an iPhone, with Get and its screenshots">
    </picture>
  </a>
  <a href="https://altshelf.app/apps?q=altstore">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/readme/search-iphone-dark.webp">
      <img src="docs/readme/search-iphone-light.webp" width="160" alt="A search for altstore on an iPhone, which found apps and sources">
    </picture>
  </a>
  <a href="https://altshelf.app/sources">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/readme/sources-iphone-dark.webp">
      <img src="docs/readme/sources-iphone-light.webp" width="160" alt="The list of sources on an iPhone, which begins with the official ones, each with an Add button">
    </picture>
  </a>
</p>

## What you can do there

- **Browse.** Today shows what the sources have published. Apps and Games have lists by category, and every source has a
  page of its own with its apps and its news.
- **Search** the apps and the sources together.
- **Get an app into the store you use.** Choose AltStore PAL, AltStore Classic, SideStore, Feather or LiveContainer
  once. Get then opens that one, and you see only what it can install.
- **See what you are getting.** Every source says who publishes it, as far as a reviewer could tell, and modified,
  jailbreak and mature apps are labelled.
- **Install the site as an app** on a phone or a computer. Pages you have opened stay readable without a connection.
- **Read it in your language:** English, German, Greek, Spanish, French or Brazilian Portuguese. What a publisher wrote
  stays as they wrote it.

## Add a source

A source is a list of apps that a developer or a community publishes as a file on the web. To propose one, give its
address to the [form on the site](https://altshelf.app/submit), which opens a pull request for you. You can also
[open an issue](https://github.com/STiXzoOR/altshelf/issues/new?template=source.yml), or add the entry yourself as
[the registry's rules](docs/patterns/registry.md) describe. Nothing is listed until a maintainer has reviewed and merged
it.

## Run it

You need Node 24 and pnpm 12.

```sh
git clone https://github.com/STiXzoOR/altshelf.git
cd altshelf
pnpm install
ALTSHELF_SNAPSHOT="$PWD/apps/web/catalogue.db" pnpm snapshot:build --limit 20
SKIP_ENV_VALIDATION=1 pnpm dev
```

The fourth line reads twenty sources into a file, so that the site has something to show. The last one serves it at
`http://localhost:3000`, without the secrets that only the submit form needs. [CONTRIBUTING.md](CONTRIBUTING.md) has the
rest of the setup.

## What is in the repository

| Workspace                                  | What it holds                                                         |
| ------------------------------------------ | --------------------------------------------------------------------- |
| [`apps/web`](apps/web)                     | The site and its API, in Next.js                                      |
| [`packages/ui`](packages/ui)               | The shared components and the design's colours, type and materials    |
| [`packages/core`](packages/core)           | The source format: a parser, the schemas, a validator and store links |
| [`packages/cli`](packages/cli)             | `altshelf`, a command line for people who maintain a source           |
| [`packages/registry`](packages/registry)   | The reviewed list of sources, one file for each                       |
| [`packages/indexer`](packages/indexer)     | The daily run that reads every source                                 |
| [`packages/db`](packages/db)               | The catalogue the run writes and the site reads, as a SQLite file     |
| [`packages/constants`](packages/constants) | The stores, the labels and the types the other workspaces share       |
| [`tooling`](tooling), [`lint`](lint)       | Shared TypeScript and test settings, and the repository's lint rules  |

## The API

The apps and sources on the site are also there as JSON. The API needs no key, and a page on any site may call it.

```sh
curl 'https://altshelf.app/api/v1/search?q=delta&limit=1'
```

```jsonc
{
  "results": [
    {
      "bundleId": "com.rileytestut.Delta",
      "name": "Delta",
      "subtitle": "Classic games in your pocket.",
      "developer": "Riley Testut",
      "category": "games",
      "labels": [],
      "kinds": ["ipa"]
      // …and its icon, colour and screenshots
    }
  ],
  "total": 14,
  "nextOffset": 1
  // …and the sources that match
}
```

One app, with every source that carries it, is at `/api/v1/apps/<bundle id>`, and one source with its apps at
`/api/v1/sources/<name>`. [The API's reference](https://altshelf.app/about#api) lists every address and field.

## Contribute

A source, a fix, a translation or a feed the parser gets wrong: all are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) says
how the work is done here, and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) how we treat each other. To report a security
problem, or to ask for a source to be removed, follow [SECURITY.md](SECURITY.md).

## Licence

[MIT](LICENSE). Work by others that is copied into this repository is listed in [THIRD_PARTY.md](THIRD_PARTY.md). The
names, icons and screenshots of the apps in the pictures above belong to their publishers.
