# Localisation

Read this before building a component that shows a string, before writing anything that formats a date, a number or a
list, and before translating. Milestone 5 delivers the routing and the catalogues per §18 of
`docs/specs/2026-09-02-altshelf-design.md`, but three of the four rules about code bind from milestone 4, because a
component that has to be reopened to be translated was built wrong rather than built early.

The shape is the one the headless libraries already assume: the primitive ships the wiring — roles, focus, keyboard,
direction — and the caller ships the words.

## How to add a text

1. Write it in `apps/web/messages/en-GB.json`, in the namespace of its page.
2. Write it in every other catalogue, in the same pull request. `catalogues.test.ts` fails until each language has it.
3. Give a sentence its values by name, and let the language put them where it wants. Never build one out of two
   messages, and never put a word of ours beside a value in code: the order is the translator's.
4. The same holds for a sentence that changes. `catalogues.test.ts` names each whose English has moved on; once it is
   translated anew, `vitest run catalogues -u` writes its mark again.
5. Whatever is counted is a `plural`, with `one` and `other` in English. Another language writes the forms it has.

`get.sourceWords` is no sentence. It lists what a publisher may call a source in the name of one, in the reader's
language and in English, parted by commas, so that "Quantum Source" is not called "the Quantum Source source".

What a translation keeps as it is: the names in braces, the tags, and the choices of a `select` (`dock`, `computer`).
What it may change: the order, the punctuation, the quotation marks, and which forms a plural has. Spanish, French and
Portuguese have `many` for millions, which may be left out.

### GOOD

```json
{ "carriersTitle": "{name} is in {count, plural, one {# source} other {# sources}}" }
```

### BAD

```tsx
<p>
  {app.name} {t('isIn')} {count} {t('sources')}
</p>
```

## How to add a language

1. Add it to `LANGUAGES` in `apps/web/i18n/routing.ts`, with its own name for itself in its own letters.
2. Put its catalogue at `apps/web/messages/<locale>.json`, whole.
3. Run `pnpm --filter @altshelf/web test`. `proxy.test.ts` says what to write into the matcher of `proxy.ts`, which is
   the one place that cannot read the list, because Next reads it without running it.

Everything else follows from the list. Never test for a language by its name: ask `routing`, or `i18n/offered.ts` for
the address a search engine is given. Look at a phone 320 px wide in the new language, and at a share image. Letters
that no font of the renderer has make that image the English one (`apps/web/lib/share-font.ts`).

## Which address a page has

`addressIn` and `addressesOf` in `apps/web/i18n/offered.ts` decide, and the metadata, the structured data and the
sitemap ask them (ADR 0050). A page of our own words has an address in each language. A page of a publisher's words has
the English one in all of them. A new kind of page that is mostly a publisher's belongs in the pattern there.

## A component takes its strings as props and never imports `next-intl`

Nothing under `packages/ui/src/components` imports a translation runtime. A string the caller knows — a card title, an
empty state, a button label — arrives as a prop. A string the component owns as behaviour, like the accessible name of
its own close button, still arrives as a prop, with an English default beside the component. Where pages of ours are the
only callers, there is no default and the prop is required: a default nobody replaced is English on a German page, and
no type says so. A shelf's paddles were.

The cost of getting this wrong is not translation, it is coupling: a primitive that reads `useTranslations` cannot
render in a story, a unit test, or any route that has not mounted a provider with the right namespace in scope.

### GOOD

```tsx
export interface SourceCardProps {
  name: string
  updatedLabel: string
}

export function SourceCard(props: SourceCardProps) {
  return (
    <article data-slot='source-card'>
      <h3>{props.name}</h3>
      <p>{props.updatedLabel}</p>
    </article>
  )
}
```

The page that renders it is where the words come from, because the page is where the locale already is.

### BAD

```tsx
import { useTranslations } from 'next-intl'

export function SourceCard(props: SourceCardProps) {
  const t = useTranslations('source')
  return (
    <article data-slot='source-card'>
      <h3>{props.name}</h3>
      <p>{t('updated')}</p>
    </article>
  )
}
```

## Every `Intl` call names its locale

`toLocaleString()` with no argument reads `navigator.language`, which is the browser's preference and not the one the
visitor chose. It is invisible in development, because the machine writing the code is usually already in the locale
being tested. It ships a German page with English month names to anyone whose browser says `en`.

The locale is a parameter, always. On a server component it comes from the awaited route params; in a component it comes
from a prop.

### GOOD

```tsx
new Intl.NumberFormat(locale, { notation: 'compact' }).format(bytes)
```

### BAD

```tsx
bytes.toLocaleString()
date.toLocaleDateString('default', { month: 'short' })
```

The second is the same bug wearing a string: `'default'` resolves to the runtime's locale, not the request's.

## Formatting goes through `next-intl`, and Day.js locale files are never loaded

One formatting system. `next-intl`'s formatter wraps `Intl.DateTimeFormat`, `Intl.NumberFormat`,
`Intl.RelativeTimeFormat` and `Intl.ListFormat`, all of which the platform ships already, and it reads the request
locale without being handed one at each call site. Formats are declared once on the request config so that `'short'`
means one thing across the site.

Day.js stays what it is in `packages/core/src/dates.ts`: a **parser** for the loose date shapes third-party feeds
publish. Loading its locale data would put a second localisation system, and its tables, into a bundle that has one. See
§18.3 for the table of what is formatted with what.

### GOOD

```tsx
const format = await getFormatter()
format.relativeTime(source.lastUpdated, now)
```

### BAD

```tsx
import 'dayjs/locale/de'

dayjs(source.lastUpdated).locale('de').fromNow()
```

Names in a table are `format.list(names, 'row')`, and never `names.join(', ')`. A size is `formatSize`, because French
counts in octets and parts thousands with a space. Capitals are CSS's `uppercase` on an element whose `lang` is right:
the browser then takes the accents off Greek ones, which `toUpperCase()` does not.

## Publisher text is not translated, and says what language it is in

An app's name, its description and its version notes are the publisher's words. We do not translate them, and we do not
correct them. The feed format has no locale for them beyond an undocumented bag of `localized*` keys, which the parser
already inverts from `{key: {locale: text}}` into `{locale: {field: text}}` — see `normalizeLocalized` in
`packages/core/src/normalize-app.ts`.

Where that bag holds an entry matching the request locale, prefer it; otherwise fall back to `base` or `en`, which is
what the clients themselves do. An element rendering publisher text whose language is known carries its own `lang`, so a
screen reader switches voice instead of reading German aloud in an English one. One whose language nobody named carries
`lang=""`, beside its `dir="auto"`: without it an English description on a Greek page is read out by a Greek voice.

### GOOD

```tsx
<p lang={description.locale ?? ''}>{description.text}</p>
```

### BAD

```tsx
<p>{t('appDescription', { text: app.localizedDescription })}</p>
```

Running publisher copy through the catalogue implies we have a translation for it. We have the publisher's one string.

## Why this is a pattern and not a milestone-5 problem

§18.5 is explicit that milestone 4's storefront components are locale-agnostic and take their strings as props, so that
nothing in them has to change when the `[locale]` segment lands. That only holds if it is true while they are being
written. The rule costs a prop today and a rewrite of every component later.

Related: `docs/patterns/components.md` for the primitive rules these sit on top of, and `docs/patterns/data.md` for
where the locale comes from on a server-rendered page.
