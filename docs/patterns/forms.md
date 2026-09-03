# Forms

Read this before adding a form. The contract is spec section 10.

## One zod schema validates on both sides

The same schema runs in the browser through the resolver and again in the server action. Two schemas drift, and the one
that drifts is always the server's.

### GOOD

```ts
// schema.ts
export const submitSchema = z.object({
  url: z.url().startsWith('https://'),
  handle: z.string().optional(),
  relationship: z.enum(['developer', 'community', 'found']),
  notes: z.string().max(500).optional()
})
```

```ts
// the action
const parsed = submitSchema.safeParse(input)
if (!parsed.success) return { ok: false, errors: parsed.error.flatten() }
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
maintainer is about to trust.

### GOOD

```ts
const quoted = escapeMarkdown(notes)
  .split('\n')
  .map((line) => `> ${line}`)
  .join('\n')
```

### BAD

```ts
const body = `## Notes\n\n${notes}`
```
