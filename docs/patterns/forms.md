# Forms

Read this before adding a form. The contract is spec section 10.

## One set of rules, a schema on the server and a small check in the browser

The server action parses every submission with the zod schema, whatever the browser made of it. The browser does not get
the schema: with its resolver it was 16.66 KB gzipped for a form of four fields (ADR 0016). It gets a check written by
hand, and react-hook-form takes that as its resolver.

Two copies of a rule drift, and the one that drifts is always the server's. So the patterns, the limits and the words
are said once, in `rules.ts`, and a test holds the schema and the check to one answer over every kind of value the form
can send. `apps/web/__tests__/conventions/client-javascript.test.ts` fails when a client module reaches zod.

### GOOD

```ts
// rules.ts
export const NOTES_LIMIT = 500
export const REFUSALS = { notes: 'must be five hundred characters or fewer' } as const
```

```ts
// schema.ts, for the action
notes: z.string().check(z.maxLength(NOTES_LIMIT, REFUSALS.notes))
```

```ts
// check.ts, for the form
if ([...notes].length > NOTES_LIMIT) {
  errors.notes = REFUSALS.notes
}
```

```ts
// check.test.ts
expect(checkSubmission(values)).toEqual(byTheSchema(values))
```

### BAD

```ts
// client
if (!url.startsWith('https://')) setError('must be https')
// action
if (!input.url) throw new Error('bad url')
```

## Render through shadcn `Field`, not hand-wired labels

`Field` associates the label, the description and the error with the control, so a screen reader announces them.
Hand-wiring gets it right the first time and wrong the third.

### GOOD

```tsx
<Field name='url'>
  <FieldLabel>Source URL</FieldLabel>
  <FieldDescription>The HTTPS address of the feed.</FieldDescription>
  <FieldControl render={<Input />} />
  <FieldError />
</Field>
```

### BAD

```tsx
<label>Source URL</label>
<input name="url" />
{error && <span className="text-destructive">{error}</span>}
```

## Visitor text is escaped before it reaches a pull request body

The submit flow opens a pull request containing text a stranger typed. It is Markdown-escaped and placed inside a quote
block, never interpolated raw — otherwise a submission can forge headings, links and checkboxes in a document a
maintainer is about to trust. The same holds for what a feed or a strange server says: `inline` puts it on one line,
escaped, for a list item or a table cell.

### GOOD

```ts
const quoted = quote(escapeMarkdown(notes))
const row = `| ${inline(app.name)} |`
```

### BAD

```ts
const body = `## Notes\n\n${notes}`
```
