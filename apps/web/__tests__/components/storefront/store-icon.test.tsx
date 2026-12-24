import { unstable_getResponseFromNextConfig } from 'next/experimental/testing/server'
import { render } from '@testing-library/react'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { STORE_IDS } from '@altshelf/constants/stores'
import { StoreIcon } from '@/components/storefront/store-icon'
import { storeOptions } from '@/modules/shell/store-options'
import nextConfig from '../../../next.config.ts'

const OPTIONS = storeOptions({
  all: 'Every store',
  pal: 'PAL',
  classic: 'Classic',
  sidestore: 'SideStore',
  feather: 'Feather',
  livecontainer: 'LiveContainer'
})

const PUBLIC = join(import.meta.dirname, '../../../public')

function pictureOf(store: string) {
  const option = OPTIONS.find((entry) => entry.value === store)
  if (option === undefined) {
    throw new Error(`no option for ${store}`)
  }
  const view = render(<StoreIcon option={option} size={36} />)
  return { icon: view.container.querySelector('[data-slot="store-icon"]')!, image: view.container.querySelector('img') }
}

/** The width and height a lossy WebP states in its frame header. */
function sizeOf(file: Buffer): number[] {
  expect(file.toString('latin1', 8, 16)).toBe('WEBPVP8 ')
  return [file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff]
}

describe('store-icon', () => {
  it.each(STORE_IDS)("is the store's own mark, from this site and at a fixed size: %s", (store) => {
    const picture = pictureOf(store)
    const image = picture.image

    expect(image).toHaveAttribute('alt', '')
    expect(image).toHaveAttribute('width', '36')
    expect(image).toHaveAttribute('height', '36')
    // As it is: the image route would be a second copy of a picture that is already small.
    expect(image!.getAttribute('src')).toMatch(/^\/icons\/stores\/[a-z]+\.webp$/)
    expect(existsSync(join(PUBLIC, image!.getAttribute('src')!))).toBe(true)
    expect(picture.icon).toHaveClass('rounded-icon', 'artwork-stroke')
    expect(picture.icon).toHaveStyle({ width: '36px', height: '36px' })
  })

  it('has one picture for the two AltStores, and one for each of the others', () => {
    const sources = STORE_IDS.map((store) => pictureOf(store).image!.getAttribute('src'))

    expect(sources[0]).toBe(sources[1])
    expect(new Set(sources).size).toBe(4)
  })

  it('has the glyph on the key colour under a picture that fails', () => {
    const picture = pictureOf('feather')

    expect(picture.icon).toHaveClass('bg-primary', 'text-primary-foreground')
    expect(picture.icon.querySelector('svg')).not.toBeNull()
    expect(picture.image).toHaveClass('data-broken:invisible')
  })

  it("is AltShelf's own mark for every store, and no picture", () => {
    const picture = pictureOf('all')

    expect(picture.image).toBeNull()
    expect(picture.icon.querySelector('svg')).not.toBeNull()
  })

  it.each(['altstore', 'sidestore', 'feather', 'livecontainer'])(
    'is a small file that a browser keeps: %s',
    async (name) => {
      const path = `/icons/stores/${name}.webp`
      const file = join(PUBLIC, path)
      expect(sizeOf(readFileSync(file))).toEqual([144, 144])
      expect(statSync(file).size).toBeLessThan(5 * 1024)

      const answer = await unstable_getResponseFromNextConfig({ url: `https://altshelf.app${path}`, nextConfig })
      expect(answer.headers.get('cache-control')).toBe('public, max-age=31536000, immutable')
    }
  )
})
