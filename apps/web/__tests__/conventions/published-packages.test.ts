import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../../../..')
const manifest = (name: string) => JSON.parse(readFileSync(join(root, `packages/${name}/package.json`), 'utf8'))

const PUBLISHED = ['core', 'cli']

/** Every `.ts` under src/, as the export subpath it should be reachable at. */
const modules = (name: string): string[] => {
  const dir = join(root, `packages/${name}/src`)
  if (!existsSync(dir)) {
    return []
  }
  const walk = (current: string, prefix: string): string[] =>
    readdirSync(current, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? walk(join(current, entry.name), `${prefix}${entry.name}/`)
        : entry.name.endsWith('.ts')
          ? [`./${prefix}${entry.name.replace(/\.ts$/, '')}`]
          : []
    )
  return walk(dir, '').toSorted()
}

/** A package only gets build and export assertions once it actually has modules to export. */
const WITH_SOURCE = () => PUBLISHED.filter((name) => modules(name).length > 0)

describe('published packages', () => {
  it('are not private and carry the fields npm needs', () => {
    for (const name of PUBLISHED) {
      const pkg = manifest(name)
      expect(pkg.private, name).not.toBe(true)
      expect(pkg.license, name).toBe('MIT')
      expect(pkg.repository, name).toBeDefined()
      expect(pkg.files, name).toContain('dist')
    }
  })

  it('build with tsdown', () => {
    for (const name of WITH_SOURCE()) {
      expect(manifest(name).scripts.build, name).toContain('tsdown')
      expect(existsSync(join(root, `packages/${name}/tsdown.config.ts`)), name).toBe(true)
    }
  })

  // A wildcard re-creates the barrel problem one level up: nothing states the public surface, so nothing can
  // review a change to it. Spec §0 "Modules": every package lists its modules one by one.
  it('list every module explicitly, never through a wildcard', () => {
    for (const name of WITH_SOURCE()) {
      const exports = manifest(name).exports as Record<string, unknown>
      const published = manifest(name).publishConfig?.exports as Record<string, unknown>
      expect(Object.keys(exports).length, name).toBeGreaterThan(0)
      for (const key of [...Object.keys(exports), ...Object.keys(published ?? {})]) {
        expect(key, `${name} exports ${key}`).not.toContain('*')
      }
    }
  })

  // The workspace map resolves to source so a consumer type-checks without building first; the publish map
  // resolves to dist. Two lists is the price, and this is what stops them diverging.
  it('publishes exactly the subpaths the workspace exposes', () => {
    for (const name of WITH_SOURCE()) {
      const pkg = manifest(name)
      expect(Object.keys(pkg.publishConfig.exports).toSorted(), name).toEqual(Object.keys(pkg.exports).toSorted())
    }
  })

  it('exposes every module under src, and nothing that is not there', () => {
    for (const name of WITH_SOURCE()) {
      expect(Object.keys(manifest(name).exports).toSorted(), name).toEqual(modules(name))
    }
  })

  // Spec §4 names the runtime dependencies @altshelf/core may carry, and the reason each is there. The package is
  // bundled by the web app, so a fifth name is a bundle decision and belongs in the spec before it belongs here.
  it('keeps @altshelf/core to the runtime dependencies the spec allows', () => {
    for (const name of Object.keys(manifest('core').dependencies ?? {})) {
      expect(['culori', 'dayjs', 'json5', 'zod'], `@altshelf/core depends on ${name}`).toContain(name)
    }
  })

  // The published map points at build output. Referencing a path the build does not emit produces a package that
  // installs and then fails on import, which no amount of local testing would catch. tsdown emits .mjs and .d.mts,
  // not .js and .d.ts. This is a string check rather than a file check so it does not depend on a build having run.
  it('points the published exports at the paths tsdown actually emits', () => {
    for (const name of WITH_SOURCE()) {
      for (const [subpath, target] of Object.entries(manifest(name).publishConfig.exports)) {
        const stem = subpath.replace(/^\.\//, '')
        expect(target, `${name} ${subpath}`).toEqual({
          types: `./dist/${stem}.d.mts`,
          default: `./dist/${stem}.mjs`
        })
      }
    }
  })

  // And when a build has run, the files are really there.
  it('emits every published path when the package is built', () => {
    for (const name of WITH_SOURCE()) {
      if (!existsSync(join(root, `packages/${name}/dist`))) {
        continue
      }
      for (const [subpath, target] of Object.entries(manifest(name).publishConfig.exports)) {
        for (const file of Object.values(target as Record<string, string>)) {
          expect(existsSync(join(root, `packages/${name}`, file)), `${name} ${subpath} -> ${file}`).toBe(true)
        }
      }
    }
  })

  it('attributes the reused MIT work', () => {
    const body = readFileSync(join(root, 'THIRD_PARTY.md'), 'utf8')
    expect(body).toContain('MIT')
    expect(body.length).toBeGreaterThan(200)
  })
})
