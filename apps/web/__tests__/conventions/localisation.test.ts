import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'
import { describe, expect, it } from 'vitest'
import messages from '../../messages/en-GB.json' with { type: 'json' }

/**
 * The three rules in `docs/patterns/localisation.md` that a review does not catch twice.
 *
 * They fail silently rather than loudly: a component that reads the runtime works until somebody renders it in a
 * story, a locale-less `Intl` call ships a German page with English month names to anyone whose browser says
 * `en`, and a key nothing reads is a string somebody will translate for nothing.
 */
const web = join(import.meta.dirname, '../../')

const componentFiles = globSync(['components/**/*.tsx'], { cwd: web })
const appFiles = globSync(['app/**/*.{ts,tsx}', 'modules/**/*.{ts,tsx}', 'components/**/*.tsx'], { cwd: web })

const read = (file: string): string => readFileSync(join(web, file), 'utf8')

describe('localisation', () => {
  it('scans the trees it guards', () => {
    expect(componentFiles.length).toBeGreaterThan(0)
    expect(appFiles.length).toBeGreaterThan(componentFiles.length)
  })

  it('has no component importing the translation runtime', () => {
    // A primitive that reads `useTranslations` cannot render in a story, a unit test, or a route without a
    // provider in scope. `docs/patterns/localisation.md`.
    const offenders = componentFiles.filter((file) => /from ['"]next-intl/.test(read(file)))

    expect(offenders).toEqual([])
  })

  it('constructs no Intl formatter outside i18n/', () => {
    const offenders = appFiles.filter((file) => /new Intl\./.test(read(file)))

    expect(offenders).toEqual([])
  })

  it('calls no locale-less toLocale* method', () => {
    const offenders = appFiles.filter((file) => /\.toLocale(String|DateString|TimeString)\(\s*\)/.test(read(file)))

    expect(offenders).toEqual([])
  })

  it('has every catalogue key read by something', () => {
    const sources = appFiles.map(read).join('\n')
    const unused = Object.entries(messages).flatMap((entry) =>
      Object.keys(entry[1] as object)
        .filter((key) => !sources.includes(`'${key}'`) && !sources.includes(`"${key}"`))
        .map((key) => `${entry[0]}.${key}`)
    )

    expect(unused).toEqual([])
  })
})
