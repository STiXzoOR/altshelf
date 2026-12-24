import { act } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { STIX } from '@altshelf/constants/test-support/catalog'
import { BrokenPictureScript } from '@/components/broken-picture-script'
import { DeferredImages } from '@/components/storefront/deferred-images'
import { SourceIcon } from '@/components/storefront/source-icon'

const listeners: [string, EventListener][] = []

/** Runs what the page would carry, as the browser does before any other script, and remembers it for the clean-up. */
const runScript = () => {
  const add = document.addEventListener.bind(document)
  const spy = vi.spyOn(document, 'addEventListener').mockImplementation((type: string, listener: unknown) => {
    listeners.push([type, listener as EventListener])
    add(type, listener as EventListener, true)
  })
  const view = render(<BrokenPictureScript />)
  // eslint-disable-next-line no-new-func, typescript/no-implied-eval
  new Function(view.container.querySelector('script')?.textContent ?? '')()
  view.unmount()
  spy.mockRestore()
}
const tell = (target: Element | null, type: string) => target?.dispatchEvent(new Event(type))

afterEach(() => {
  for (const [type, listener] of listeners.splice(0)) {
    document.removeEventListener(type, listener, true)
  }
  document.body.replaceChildren()
})

describe('BrokenPictureScript', () => {
  it('marks a picture that fails, and nothing else that does', () => {
    runScript()
    document.body.innerHTML = '<img id="a"><video id="b"></video>'
    tell(document.querySelector('#a'), 'error')
    tell(document.querySelector('#b'), 'error')

    expect(document.querySelector('#a')).toHaveAttribute('data-broken')
    expect(document.querySelector('#b')).not.toHaveAttribute('data-broken')
  })

  it('takes the mark away from one that loads after all', () => {
    runScript()
    document.body.innerHTML = '<img id="a">'
    tell(document.querySelector('#a'), 'error')
    tell(document.querySelector('#a'), 'load')

    expect(document.querySelector('#a')).not.toHaveAttribute('data-broken')
  })

  it('is kept by React as it takes the page over, without a word', async () => {
    runScript()
    const said = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const root = document.createElement('div')
    document.body.append(root)
    root.innerHTML = renderToString(<SourceIcon source={STIX} />)
    tell(root.querySelector('img'), 'error')
    // eslint-disable-next-line require-await
    await act(async () => {
      hydrateRoot(root, <SourceIcon source={STIX} />)
    })

    expect(root.querySelector('img')).toHaveAttribute('data-broken')
    expect(said).not.toHaveBeenCalled()
    said.mockRestore()
  })

  it('leaves the second try to the listener that comes later, unmarked while it is made', () => {
    runScript()
    const image = document.createElement('img')
    image.src = '/_next/image?url=https%3A%2F%2Fcdn.example.invalid%2Fa.png&w=64&q=75'
    Object.defineProperty(image, 'complete', { value: true, configurable: true })
    Object.defineProperty(image, 'naturalWidth', { value: 0, configurable: true })
    document.body.append(image)
    tell(image, 'error')
    render(<DeferredImages />)

    expect(image).toHaveAttribute('src', 'https://cdn.example.invalid/a.png')
    expect(image).not.toHaveAttribute('data-broken')

    tell(image, 'error')
    expect(image).toHaveAttribute('data-broken')
  })
})
