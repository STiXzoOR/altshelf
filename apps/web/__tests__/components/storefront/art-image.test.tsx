import { fireEvent } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ArtImage } from '@/components/storefront/art-image'
import { render } from '../../helpers/render'

/** A picture that leaves its ground when it fails: no broken-image glyph, and nothing standing where it would be. */
const SRC = 'https://raw.githubusercontent.com/example/altsource/main/delta-1.png'

const imageIn = (container: HTMLElement): HTMLImageElement | null => container.querySelector('img')

describe('art-image', () => {
  it('fills its box, says nothing to a reader, and asks for the width it is painted at', () => {
    const view = render(<ArtImage src={SRC} sizes='136px' className='object-cover' />)

    expect(imageIn(view.container)).toHaveAttribute('alt', '')
    expect(imageIn(view.container)).toHaveAttribute('sizes', '136px')
    expect(imageIn(view.container)).toHaveClass('object-cover', 'data-broken:invisible')
  })

  it('leaves the tree when it fails', () => {
    const view = render(<ArtImage src={SRC} sizes='136px' />)
    fireEvent.error(imageIn(view.container)!)

    expect(imageIn(view.container)).toBeNull()
  })

  it('stays for the one retry with the file as published, and leaves when that fails too', () => {
    // `deferred-images` listens before React does: it marks the image retried and gives it the file's own address.
    const view = render(<ArtImage src={SRC} sizes='136px' />)
    const image = imageIn(view.container)!
    image.dataset['retried'] = ''
    fireEvent.error(image)
    expect(imageIn(view.container)).not.toBeNull()

    image.dataset['broken'] = ''
    fireEvent.error(image)
    expect(imageIn(view.container)).toBeNull()
  })
})
