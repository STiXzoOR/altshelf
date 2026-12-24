import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { DESKTOP_QUERY, PHONE_QUERY, TABLET_QUERY } from '@altshelf/ui/lib/device-class'

const css = readFileSync(join(import.meta.dirname, '../../src/styles/globals.css'), 'utf8')

const variantOf = (name: string) => new RegExp(`@custom-variant ${name} \\{\\s*@media (.+?) \\{`).exec(css)?.[1]

it("states the same three conditions as the stylesheet's custom variants", () => {
  expect(variantOf('phone')).toBe(PHONE_QUERY)
  expect(variantOf('tablet')).toBe(TABLET_QUERY)
  expect(variantOf('desktop')).toBe(DESKTOP_QUERY)
})
