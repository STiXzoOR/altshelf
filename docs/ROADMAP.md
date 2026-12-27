# What is still open

The redesign is live since 25 December 2026. This is what is left, in the order it matters. Something that is put off is
written here, with its reason, or it is an [issue](https://github.com/STiXzoOR/altshelf/issues) (ADR 0025). Something
that is done is taken off the list: the history and the [decision records](adr) keep the rest.

"Milestone" and its number are the specification's ([section 16](specs/2026-09-02-altshelf-design.md)).

## The site as it is

- **The first visit to Apps.** Its document is the largest of the site, and a slow phone takes over two seconds for it.
- **The offline pages.** The service worker fetches the page for "no connection" in all six languages on a first visit.
  One is enough.
- **Pictures of every page.** Tests compare words and behaviour, and nothing compares what a page looks like. Each page
  should have one picture for each class of device, in light and in dark.
- **Budgets.** Lighthouse was off from 23 to 27 December, and the redesign went past its limit meanwhile: a page fetches
  about 510 KB of scripts, a third of it after it has settled, and 420 is allowed. Either the scripts shrink or the
  limit is set again with its reason. It does not measure Games and Search yet.
- **Dead pictures.** The catalogue has a table for addresses of pictures that no longer answer (`image_health`), and
  nothing fills it.
- **Sizes of screenshots.** One whose size a feed does not give is shown as a phone's until it has loaded.

## STiX's own source (milestone 7)

- The source moves into this repository as `sources/stix`, and a run of `altshelf build` makes its two feeds.
- The addresses people have already added keep working: a mirror writes them after every deployment.

## A storefront of your own (milestone 8)

- **One source alone.** The same pages for a single source, on its own address
  ([ADR 0038](adr/0038-single-source-mode-is-deferred-past-launch.md)), with instructions in the README.
- **News from AltShelf itself.** The site's own announcements, as files in this repository, beside the publishers' news.
- **`@altshelf/core` and `@altshelf/cli` on npm.** Both are ready to be published and neither has been.
