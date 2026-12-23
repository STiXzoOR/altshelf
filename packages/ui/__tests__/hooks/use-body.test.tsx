import { renderToString } from 'react-dom/server'
import { renderHook } from '@testing-library/react'
import { expect, it } from 'vitest'
import { useBody } from '@altshelf/ui/hooks/use-body'

function Where() {
  return <p>{useBody() === undefined ? 'nowhere' : 'the body'}</p>
}

it('is the body in the browser and nothing on the server', () => {
  expect(renderHook(() => useBody()).result.current).toBe(document.body)
  expect(renderToString(<Where />)).toContain('nowhere')
})
