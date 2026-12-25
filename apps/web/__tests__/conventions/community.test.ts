import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

const root = join(import.meta.dirname, '../../../..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')
const form = (name: string) => parse(read(`.github/ISSUE_TEMPLATE/${name}`))
interface IssueForm {
  body: { id?: string; type?: string }[]
}

const ids = (form: IssueForm) => form.body.filter((field) => field.id).map((field) => field.id)

const FORMS = ['bug.yml', 'feature.yml', 'source.yml', 'report.yml']

describe('community health', () => {
  it('ships every root file the spec lists', () => {
    for (const file of ['CONTRIBUTING.md', 'CODE_OF_CONDUCT.md', 'SECURITY.md']) {
      expect(read(file).length, file).toBeGreaterThan(200)
    }
  })

  it('covers the four things CONTRIBUTING must explain', () => {
    const body = read('CONTRIBUTING.md')
    expect(body).toContain('pnpm check')
    expect(body).toMatch(/add a source/i)
    expect(body).toMatch(/add a component/i)
    expect(body).toMatch(/corpus/i)
  })

  it('adopts Contributor Covenant 2.1', () => {
    const body = read('CODE_OF_CONDUCT.md')
    expect(body).toContain('Contributor Covenant')
    expect(body).toContain('2.1')
  })

  it('names a reporting address and a takedown path', () => {
    const body = read('SECURITY.md')
    expect(body).toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/)
    expect(body).toContain('## Takedown')
  })

  it('routes conduct reports to the same address SECURITY.md publishes', () => {
    const address = read('SECURITY.md').match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0]
    expect(address).toBeTypeOf('string')
    expect(read('CODE_OF_CONDUCT.md')).toContain(address)
  })

  it('gives every issue form the keys GitHub requires', () => {
    for (const file of FORMS) {
      const f = form(file)
      expect(f.name, file).toBeTypeOf('string')
      expect(f.description, file).toBeTypeOf('string')
      expect(Array.isArray(f.body), file).toBe(true)
      for (const field of f.body) {
        expect(['markdown', 'input', 'textarea', 'dropdown', 'checkboxes'], file).toContain(field.type)
        if (field.type !== 'markdown') {
          expect(field.id, `${file}:${field.type}`).toBeTypeOf('string')
        }
      }
    }
  })

  it('asks the source form for the fields the submit flow will send', () => {
    expect(ids(form('source.yml'))).toEqual(expect.arrayContaining(['url', 'handle', 'relationship', 'notes']))
  })

  it('prefills the report form with a url and an id', () => {
    expect(ids(form('report.yml'))).toEqual(expect.arrayContaining(['url', 'entity-id']))
  })

  it('sends nobody to Discussions, which the repository has switched off', () => {
    expect(read('.github/ISSUE_TEMPLATE/config.yml')).not.toMatch(/discussions/i)
  })

  it('gives both snapshot commands the path they stop without', () => {
    const body = read('CONTRIBUTING.md')

    expect(body).toMatch(/ALTSHELF_SNAPSHOT="\$PWD\/[^"]+\.db"/)
    expect(body).not.toMatch(/`ALTSHELF_SNAPSHOT`, which defaults to/)
  })

  it('turns blank issues off so every report arrives through a form', () => {
    expect(parse(read('.github/ISSUE_TEMPLATE/config.yml')).blank_issues_enabled).toBe(false)
  })
})
