import * as React from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { PageArrives, usePageIsHere, useWaitsForPage } from '@/lib/page-here'

const turn = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 50)
  })

const said: boolean[] = []

/** Around the page, as what every page shares is. */
function Around(props: React.PropsWithChildren) {
  said.push(usePageIsHere())
  return props.children
}

let script: Promise<void> | undefined
function Late() {
  if (script !== undefined) {
    React.use(script)
  }
  return <p>late</p>
}

function Tabs(props: React.PropsWithChildren) {
  useWaitsForPage()
  return (
    <React.Activity>
      <PageArrives />
      {props.children}
    </React.Activity>
  )
}

beforeAll(() => vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false))
afterAll(() => vi.unstubAllGlobals())

it('is said once React has taken over the page, and not when it has only what is around it', async () => {
  const site = (
    <Around>
      <Tabs>
        <Late />
      </Tabs>
    </Around>
  )
  const box = document.createElement('div')
  box.innerHTML = renderToString(site)
  document.body.append(box)
  said.length = 0
  let come = () => {}
  script = new Promise((resolve) => {
    come = resolve
  })
  const root = hydrateRoot(box, site)
  await turn()
  expect(new Set(said)).toEqual(new Set([false]))

  come()
  await turn()
  expect(said.at(-1)).toBe(true)
  root.unmount()
})
