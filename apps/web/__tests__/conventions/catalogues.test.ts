import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { routing } from '@/i18n/routing'
import { problemsIn } from '../helpers/catalogues.ts'

/**
 * A language that is offered is whole (ADR 0050).
 *
 * A search engine is given an address in every language there is, so a page with English sentences on it is a fault and
 * not a beginning. Whether a translation is good is for somebody who speaks the language; this is what a machine can see.
 */
const FOLDER = join(import.meta.dirname, '../../messages')
const read = (locale: string) => JSON.parse(readFileSync(join(FOLDER, `${locale}.json`), 'utf8'))

const COUNT = '{count, plural, one {# app} other {# apps}}'
const problems = (english: string, translation: string, locale = 'de') =>
  problemsIn({ hub: { key: english } }, { hub: { key: translation } }, locale)

describe('a translation', () => {
  it('is right when it says the same with the same values, in its own order and with its own forms', () => {
    expect(problems('{name} has {count, number} apps', '{count, number} Apps hat {name}')).toEqual([])
    expect(problems(COUNT, '{count, plural, =0 {καμία εφαρμογή} one {# εφαρμογή} other {# εφαρμογές}}', 'el')).toEqual(
      []
    )
    expect(problems(COUNT, '{count, plural, one {# app} many {# d’apps} other {# apps}}', 'fr')).toEqual([])
    // A language can need a plural where English has none.
    expect(problems('{count, number} more', '{count, plural, one {# weitere} other {# weitere}}')).toEqual([])
  })

  it.each([
    ['a key that is missing', { hub: {} }, ['hub.key: is missing']],
    ['nothing in place of a word', { hub: { key: ' ' } }, ['hub.key: is missing']],
    ['a namespace that is missing', {}, ['hub.key: is missing']],
    ['a key English has not', { hub: { key: 'Ja', other: 'Nein' } }, ['hub.other: is not in English']]
  ])('is wrong with %s', (_what, translation, expected) => {
    expect(problemsIn({ hub: { key: 'Yes' } }, translation, 'de')).toEqual(expected)
  })

  it.each([
    ['a value left out', 'From {name}', 'Aus', ['hub.key: lacks {name: text}']],
    [
      'a value translated',
      'From {name}',
      'Aus {Name}',
      ['hub.key: lacks {name: text}', 'hub.key: has {Name: text}, which nobody gives it']
    ],
    ['a tag left out', 'Read <link>this</link>', 'Lies das', ['hub.key: lacks {link: tag}']],
    ['a count that is only written', COUNT, '{count, number} Apps', ['hub.key: does not count {count}']],
    ['a form that is missing', COUNT, '{count, plural, other {# Apps}}', ['hub.key: lacks "one" for {count}']],
    [
      'a form the language has not',
      COUNT,
      '{count, plural, one {# App} few {# Apps} other {# Apps}}',
      ['hub.key: has "few" for {count}, which de does not']
    ],
    [
      'a choice translated',
      '{place, select, dock {Dock} other {Home}}',
      '{place, select, leiste {Dock} other {Home}}',
      [
        'hub.key: lacks {place: one of dock, other}',
        'hub.key: has {place: one of leiste, other}, which nobody gives it'
      ]
    ]
  ])('is wrong with %s', (_what, english, translation, expected) => {
    expect(problems(english, translation)).toEqual(expected)
  })

  it('is wrong when it cannot be read', () => {
    expect(problems(COUNT, '{count, plural, one {# App}')).toEqual([expect.stringMatching(/^hub\.key: cannot be read/)])
  })
})

describe('the catalogues', () => {
  it('are one for each language, and none for a language that is not offered', () => {
    expect(readdirSync(FOLDER).toSorted()).toEqual(routing.locales.map((locale) => `${locale}.json`).toSorted())
  })

  it.each(routing.locales)('%s is whole, and every message takes what its page gives it', (locale) => {
    expect(problemsIn(read(routing.defaultLocale), read(locale), locale)).toEqual([])
  })

  /**
   * A sentence that is translated and then changes in English says something else in five languages, and nothing above
   * sees it. This names it. Translate it anew, and then write the marks again with `vitest run catalogues -u`.
   */
  it('are made from the English there is now', async () => {
    const catalogue: Record<string, Record<string, string>> = read(routing.defaultLocale)
    const marks = Object.entries(catalogue).flatMap(([namespace, words]) =>
      Object.entries(words).map(
        ([key, message]) => `${namespace}.${key} ${createHash('sha256').update(message).digest('hex').slice(0, 8)}`
      )
    )

    await expect(`${marks.join('\n')}\n`).toMatchFileSnapshot('./translated-from.txt')
  })

  // `get.sourceWords` is a list of words and no sentence: what a source may call itself. It is not the English list
  // translated. Each language has the English words, because most sources have an English name, and then its own.
  it.each(routing.locales)('%s has the English words for a source in its list, and its own after them', (locale) => {
    expect(read(locale).get.sourceWords).toMatch(/^source, repo(?:, [^\s,]+)*$/)
  })
})
