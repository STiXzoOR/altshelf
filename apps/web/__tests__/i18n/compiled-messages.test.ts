import { createTranslator } from 'next-intl'
import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { mergeCatalogues } from '@/i18n/catalogue'
import { FORMATS } from '@/i18n/formats'
import { routing } from '@/i18n/routing'

/**
 * The build compiles the messages, so that no reader downloads the parser for them (`precompile` in `next.config.ts`).
 * Every other test reads them as they are written. This holds the two together: each message, in each language, comes out
 * of the build's own loader and formatter as the same words.
 */
const web = join(import.meta.dirname, '../..')
const nextIntl = createRequire(createRequire(import.meta.url).resolve('next-intl/plugin'))

type Values = Record<string, number | string>
type Compiled = Record<string, Record<string, unknown>>
type Written = Record<string, Record<string, string>>
type FormatMessage = (key: string, message: unknown, values: Values, options: object) => unknown
type Loader = (this: object, source: string) => void

const importOf = async <Default>(path: string): Promise<Default> => {
  const loaded: { default: Default } = await import(/* @vite-ignore */ pathToFileURL(path).href)
  return loaded.default
}

const pathOf = (locale: string): string => join(web, 'messages', `${locale}.json`)
const written = (locale: string): Written => JSON.parse(readFileSync(pathOf(locale), 'utf8'))

/** What the build makes of a catalogue: a module, whose one value is JSON. */
async function compile(source: string, locale: string): Promise<Compiled> {
  const load = await importOf<Loader>(nextIntl.resolve('next-intl/extractor/catalogLoader'))
  const code = await new Promise<string>((resolve, reject) => {
    load.call(
      {
        getOptions: () => ({ messages: { format: 'json', precompile: true } }),
        async: () => (error: Error | null, result?: string) => (error === null ? resolve(result ?? '') : reject(error)),
        resourcePath: pathOf(locale),
        rootContext: web
      },
      source
    )
  })
  const json = /^export default JSON\.parse\((.*)\);$/s.exec(code)?.[1] ?? ''
  return JSON.parse(JSON.parse(json))
}

const compiled = async (locale: string): Promise<Compiled> =>
  await compile(readFileSync(pathOf(locale), 'utf8'), locale)

const COUNTS = [0, 1, 2, 5, 1234]

/** A message's arguments, once for each count worth asking about. */
function valuesFor(message: string): Values[] {
  const names = [...message.matchAll(/\{(\w+)(,\s*(?:plural|number))?/g)]
  return COUNTS.map((count) =>
    Object.fromEntries(
      names.map((match) => [match[1] ?? '', match[2] === undefined ? `the ${match[1]}` : count] as const)
    )
  )
}

it('are never asked for raw, which would hand the page the compiled form', () => {
  const asking = ['app', 'components', 'hooks', 'i18n', 'lib', 'modules'].flatMap((folder) =>
    readdirSync(join(web, folder), { recursive: true, encoding: 'utf8' })
      .filter((name) => /\.tsx?$/.test(name))
      .filter((name) => /\.raw\(/.test(readFileSync(join(web, folder, name), 'utf8')))
      .map((name) => join(folder, name))
  )

  expect(asking).toEqual([])
})

it('are empty where they were, which is how a language that is not whole is told', async () => {
  expect(await compile('{"hub":{"title":"","apps":"Apps"}}', 'de')).toEqual({ hub: { title: '', apps: 'Apps' } })
})

describe.each(routing.locales)('the messages the build compiles, in %s', (locale) => {
  it('say what they say as written', async () => {
    const format = await importOf<FormatMessage>(nextIntl.resolve('use-intl/format-message/format-only'))
    const messages = mergeCatalogues(written(routing.defaultLocale), written(locale))
    const built: Compiled = mergeCatalogues(
      (await compiled(routing.defaultLocale)) as Written,
      (await compiled(locale)) as Written
    )
    const options = {
      locale,
      timeZone: 'UTC',
      globalFormats: FORMATS,
      formatters: {
        getNumberFormat: (...args: ConstructorParameters<typeof Intl.NumberFormat>) => new Intl.NumberFormat(...args),
        getPluralRules: (...args: ConstructorParameters<typeof Intl.PluralRules>) => new Intl.PluralRules(...args)
      }
    }
    let checked = 0

    for (const [namespace, entries] of Object.entries(messages)) {
      const translate = createTranslator({ locale, messages: { words: entries }, namespace: 'words', timeZone: 'UTC' })
      for (const [key, message] of Object.entries(entries)) {
        for (const values of valuesFor(message)) {
          expect(format(key, built[namespace]?.[key], values, options), `${namespace}.${key}`).toBe(
            translate(key, values)
          )
          checked += 1
        }
      }
    }

    expect(checked).toBeGreaterThan(500)
  })
})
