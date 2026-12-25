---
title: A tab answers the touch, and stays once it is opened
status: accepted
date: 2026-12-25
decision:
  The tab bar belongs to the layout once the first page is idle, so no page that comes replaces it under a finger. The
  four tabs are fetched whole, and a tab that is left is hidden and not dropped. A shelf's rows are sent as data and
  drawn as far as the screen shows them.
spec: docs/specs/2026-09-02-altshelf-design.md#72-rendering
---

## Context

The redesign went live on 2026-12-25, and its maintainer found it unusable on an iPhone: seconds from a tap to any
answer. Measured the same day on `next start` with the real catalogue, in Chromium as a phone with the processor four
times slower:

- A tap on a tab showed nothing until the next page was there, 0.5 to 2.3 s later.
- `/apps` and `/sources` read a query (ADR 0048), so the router fetched only their frame ahead, and a tap waited for the
  network.
- Every tap, and every step back, drew the whole page anew: 3.2 s of the main thread for the first Apps, 1.1 to 1.4 s
  for a later one.
- `/apps` was 1.3 MB, of which 0.5 MB was the page once more for the router. A row was sent as 3.3 KB of elements, with
  0.4 KB of data in them.

## Decision

- **The word and the glyph of a tab are lit at the touch, and the fill goes with the click.** `aria-current` waits for
  the page, because it says where the reader is.
- **The layout keeps the bar** (`modules/shell/lasting-tab-bar.tsx`). The server draws it with the page, which knows its
  tab. Once the first page is idle the layout draws the same bar beside the page, and each page says what is in it.
- **The fill is moved by the compositor and by no view transition.** React holds the next page back until a view
  transition is over, which was 380 ms. One that began under a finger lost 2 of 50 taps in a test.
- **The tabs are fetched whole** (`modules/shell/tabs-ahead.ts`), one after another in the moments the first page is
  idle. Not on a desktop, which has no tab bar, and not for a reader who asks to save data. Safari does not say who
  does.
- **What is fetched counts as fresh for an hour** (`staleTimes.static`), in place of five minutes.
- **A tab that is left stays in the page, hidden** (`modules/shell/open-tabs.tsx`). Next does this with Cache Components
  on, which ADR 0044 rules out, so the layout does it for the four tabs and Search, four of them at most: an iPhone ends
  a page that has grown too large. It reads the router's own contexts from `next/dist`, which are no public interface.
- **A shelf's rows are data** (`components/storefront/lockup-strip.tsx`). The server draws four columns, a page reached
  by a tap as many as its device shows, and the rest comes when the shelf is near the screen.
- **Every press shows something at once** (`modules/shell/coming-page.ts`), because a page that is cold takes a second
  and more and the router shows nothing until all of it is there. An app and a source have their head, of what the row
  knows: the icon and the name. Get comes with the page, because a sheet that opened from the head would shut with it. A
  tab has its title, if it is not there within 100 ms. The head stands in the page's own place, with the page it was
  pressed on hidden. Not on a desktop, whose sidebar is part of the page. Any other link looks pressed until its page
  comes. The hidden page's scroll position is kept by the layout, because the browser takes a document that has become
  short to be at its top.
- **A page that is on its way is asked for once, and the last press wins** (`i18n/asking.tsx`). The router begins anew
  at every press, so a reader who pressed again waited from the start.
- **A press before React listens is held and repeated until it gets through** (`components/early-press-script.tsx`). On
  a button it was lost, and on a link the browser loaded the site anew.
- **The service worker leaves the router's requests alone.** After three seconds it had failed them, and the browser
  then loaded the site anew.

## Consequences

- A tap on a tab, and a step back to one, asks for nothing. A visit asks for `/apps` and `/sources` whole, whether or
  not the reader opens them, and the edge keeps those answers for a minute only (ADR 0048).
- A tab open for days shows what it showed when it was fetched, for as long as nobody taps. A tap more than an hour
  after that asks the server again, and an answer from another deployment makes the browser load the site anew. So a
  reader sees an old page for an hour of tapping at most, and the first tap after a night waits for the network.
- React hydrates what is in an `Activity` last, and draws it anew when anything above it changes before that. So what is
  around the page answers as the server did until the page is here (`lib/page-here.ts`), and `hydration.spec.ts` holds
  it.
- What draws itself waits for the finger (`lib/finger.ts`): Safari on an iPhone gives no click to a tap during which
  something that answers to clicks comes into the page.
- A failed render of `/apps` or `/sources` can reach the router as a good answer (ADR 0048), and is then kept for the
  hour as well: the tab shows the error until it is asked to try again or the page is reloaded.
- Only the tabs are kept. The pages inside them have no end, and the stylesheet asks of the document whether it has a
  product's bar.
- A hidden tab gives up its name, `main`, or the skip link would lead into it.
- What is past a shelf's fourth column is in no markup the server sends. A crawler has it from the lists and the
  sitemap.
- An upgrade of Next has to be tried with a tap from tab to tab and a step back: a change of its contexts shows nowhere
  else.
