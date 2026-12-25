interface JsonLdProps {
  /** What `modules/seo/structured-data.ts` makes, one for each thing the page is about. */
  data: readonly object[]
}

/**
 * Structured data, as one script a browser does not run.
 *
 * Names and descriptions in it are publishers' text. `<` is written as an escape that JSON reads back, so none of them can
 * end the element or begin another.
 */
export function JsonLd(props: JsonLdProps) {
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': props.data }).replaceAll(
    '<',
    String.raw`\u003c`
  )

  return <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: json }} />
}
