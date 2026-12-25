import { createRequire } from 'node:module'

/**
 * What is wrong with a translation, beside the English it is of: a key too few or too many, a message that cannot be
 * read, and one that does not take the values the page gives it.
 */
type Catalogue = Readonly<Record<string, Readonly<Record<string, string>>>>

interface Element {
  type: number
  value?: string
  options?: Record<string, { value: Element[] }>
  children?: Element[]
}

/** The parser next-intl reads a message with, by the way it finds it: none of these is a dependency of ours. */
const parserPath = ['next-intl', 'use-intl/core', 'intl-messageformat', '@formatjs/icu-messageformat-parser'].reduce(
  (from, name) => createRequire(from).resolve(name),
  import.meta.url
)
const parser: { parse: (message: string) => Element[] } = createRequire(import.meta.url)(parserPath)

/** The parser's numbers for what a message is made of. */
const KINDS: Readonly<Record<number, string>> = { 1: 'text', 2: 'number', 3: 'date', 4: 'time', 8: 'tag' }
const SELECT = 5
const PLURAL = 6

interface Shape {
  /** Every value a message takes, with its kind. A number that is counted and one that is only written are both numbers. */
  takes: Set<string>
  /** What it counts, with the forms it has for that. */
  counts: Map<string, Set<string>>
}

function shapeOf(elements: readonly Element[], shape: Shape = { takes: new Set(), counts: new Map() }): Shape {
  for (const element of elements) {
    const name = element.value ?? ''
    const options = Object.entries(element.options ?? {})
    if (element.type === PLURAL) {
      shape.takes.add(`${name}: number`)
      shape.counts.set(name, new Set([...(shape.counts.get(name) ?? []), ...options.map(([form]) => form)]))
    } else if (element.type === SELECT) {
      shape.takes.add(
        `${name}: one of ${options
          .map(([option]) => option)
          .toSorted()
          .join(', ')}`
      )
    } else if (KINDS[element.type] !== undefined) {
      shape.takes.add(`${name}: ${KINDS[element.type]}`)
    }
    for (const [, option] of options) {
      shapeOf(option.value, shape)
    }
    shapeOf(element.children ?? [], shape)
  }

  return shape
}

/** The forms a language has for a count, and the ones among them that every small count needs. */
function formsOf(locale: string) {
  const rules = new Intl.PluralRules(locale)

  return {
    known: new Set<string>(rules.resolvedOptions().pluralCategories),
    needed: new Set<string>(Array.from({ length: 101 }, (_, count) => rules.select(count)))
  }
}

function problemsOf(english: string, translation: string, locale: string): string[] {
  let theirs: Shape
  try {
    theirs = shapeOf(parser.parse(translation))
  } catch (error) {
    return [`cannot be read (${error instanceof Error ? error.message : String(error)})`]
  }
  const ours = shapeOf(parser.parse(english))
  const forms = formsOf(locale)

  return [
    ...[...ours.takes].filter((value) => !theirs.takes.has(value)).map((value) => `lacks {${value}}`),
    ...[...theirs.takes]
      .filter((value) => !ours.takes.has(value))
      .map((value) => `has {${value}}, which nobody gives it`),
    ...[...ours.counts.keys()].filter((name) => !theirs.counts.has(name)).map((name) => `does not count {${name}}`),
    ...[...theirs.counts].flatMap(([name, own]) => [
      ...[...forms.needed].filter((form) => !own.has(form)).map((form) => `lacks "${form}" for {${name}}`),
      ...[...own]
        .filter((form) => !form.startsWith('=') && !forms.known.has(form))
        .map((form) => `has "${form}" for {${name}}, which ${locale} does not`)
    ])
  ]
}

/** Every problem of a translation, as `namespace.key: what`. A whole and right one has none. */
export function problemsIn(english: Catalogue, translation: Catalogue, locale: string): string[] {
  const wordOf = (catalogue: Catalogue, namespace: string, key: string) => catalogue[namespace]?.[key]
  const extra = Object.entries(translation).flatMap(([namespace, words]) =>
    Object.keys(words)
      .filter((key) => wordOf(english, namespace, key) === undefined)
      .map((key) => `${namespace}.${key}: is not in English`)
  )
  const own = Object.entries(english).flatMap(([namespace, words]) =>
    Object.entries(words).flatMap(([key, message]) => {
      const translated = wordOf(translation, namespace, key)?.trim() ?? ''
      const problems = translated === '' ? ['is missing'] : problemsOf(message, translated, locale)

      return problems.map((problem) => `${namespace}.${key}: ${problem}`)
    })
  )

  return [...own, ...extra]
}
