import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import config, { LEFT_OUT } from '../../../../oxlint.config.ts'

const root = join(import.meta.dirname, '../../../..')

interface PrintedConfig {
  rules: Record<string, unknown>
}

/** What oxlint makes of the configuration, rather than what the file says. */
function printed(): PrintedConfig {
  const answer: PrintedConfig = JSON.parse(
    execFileSync(join(root, 'node_modules/.bin/oxlint'), ['--print-config'], { cwd: root, encoding: 'utf8' })
  )
  return answer
}

/** oxlint accepts a plugin under more than one name, and prints its own. */
const known = (rule: string) =>
  rule
    .replace(/^@typescript-eslint\//, 'typescript/')
    .replace(/^import-x\//, 'import/')
    .replace(/^jsx_a11y\//, 'jsx-a11y/')
    .replace(/^react-hooks\//, 'react/')

const isOn = (setting: unknown) =>
  !['off', 'allow', '0'].includes(String(Array.isArray(setting) ? setting[0] : setting))

const effective = new Map(Object.entries(printed().rules).map(([rule, setting]) => [known(rule), setting]))
const preset = Object.entries(config.extends?.[0]?.rules ?? {}).filter(([, setting]) => isOn(setting))

describe("Cloudflare's lint preset", () => {
  it('is on, but for the rules the configuration leaves out by name', () => {
    const missing = preset.map(([rule]) => rule).filter((rule) => !isOn(effective.get(known(rule)) ?? 'off'))
    expect(missing.toSorted()).toEqual(Object.keys(LEFT_OUT).toSorted())
  })

  it('leaves no rule out without a reason', () => {
    for (const [rule, reason] of Object.entries(LEFT_OUT)) {
      expect(reason.length, rule).toBeGreaterThan(20)
    }
  })

  it('cites only sections the style contract has', () => {
    const contract = readFileSync(join(root, 'docs/patterns/code-style.md'), 'utf8')
    for (const reason of Object.values(LEFT_OUT)) {
      for (const cited of reason.matchAll(/§(\d+)/g)) {
        expect(contract).toMatch(new RegExp(`^## ${cited[1]}\\. `, 'm'))
      }
    }
  })

  it('leaves the house rules on', () => {
    for (const rule of [
      'no-index-files',
      'no-inline-object-type',
      'no-lucide',
      'no-object-destructuring',
      'no-radix'
    ]) {
      expect(isOn(effective.get(`altshelf-style/${rule}`)), rule).toBe(true)
    }
  })
})
