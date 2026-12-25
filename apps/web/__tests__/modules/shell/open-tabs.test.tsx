import * as React from 'react'
import { LayoutRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { OpenTabs } from '@/modules/shell/open-tabs'

/** What the router does to a layout: the same children, and another place in its contexts. */
type Place = NonNullable<React.ContextType<typeof LayoutRouterContext>>

const placeAt = (url: string) => ({ url }) as Place

const drawn: string[] = []
const mounted: string[] = []

/** The router's own outlet: it draws the page its context says, whatever its props. */
function Outlet() {
  const url = React.useContext(LayoutRouterContext)?.url ?? ''
  const [count, setCount] = React.useState(0)
  drawn.push(url)
  React.useEffect(() => {
    mounted.push(url)
    return () => {
      mounted.splice(mounted.indexOf(url), 1)
    }
  }, [url])

  return (
    <button type='button' data-page={url} onClick={() => setCount(count + 1)}>
      {url} {React.useContext(PathnameContext)} {count}
    </button>
  )
}

interface RouterProps {
  pathname: string
  place: Place
}

function Router(props: RouterProps) {
  return (
    <PathnameContext.Provider value={props.pathname}>
      <LayoutRouterContext.Provider value={props.place}>
        <OpenTabs>{OUTLET}</OpenTabs>
      </LayoutRouterContext.Provider>
    </PathnameContext.Provider>
  )
}
const OUTLET = <Outlet />

const pages = () => [...document.querySelectorAll<HTMLElement>('[data-page]')].map((page) => page.dataset['page'])

beforeEach(() => {
  drawn.length = 0
  mounted.length = 0
})

describe('the tabs a reader has opened', () => {
  it('stay in the document when another is shown, hidden and at rest', async () => {
    const view = render(<Router pathname='/apps' place={placeAt('/apps')} />)
    const apps = screen.getByRole('button')
    await act(async () => view.rerender(<Router pathname='/games' place={placeAt('/games')} />))

    expect(apps).toBeInTheDocument()
    expect(apps).not.toBeVisible()
    expect(screen.getByRole('button')).toHaveTextContent('/games /games 0')
    expect(mounted).toEqual(['/games'])
  })

  it('come back as the reader left them, and are not drawn again for it', async () => {
    const apps = placeAt('/apps')
    const view = render(<Router pathname='/apps' place={apps} />)
    await userEvent.click(screen.getByRole('button'))
    const element = screen.getByRole('button')
    await act(async () => view.rerender(<Router pathname='/games' place={placeAt('/games')} />))
    drawn.length = 0
    await act(async () => view.rerender(<Router pathname='/apps' place={apps} />))

    expect(screen.getByRole('button')).toBe(element)
    expect(element).toHaveTextContent('/apps /apps 1')
    // The one that is left may be, once there is nothing better to do.
    expect(drawn).not.toContain('/apps')
  })

  it('show what the router brings, where it brings the same address anew', async () => {
    const view = render(<Router pathname='/apps' place={placeAt('/apps')} />)
    const element = screen.getByRole('button')
    await act(async () => view.rerender(<Router pathname='/apps' place={placeAt('/apps?q=delta')} />))

    expect(screen.getByRole('button')).toBe(element)
    expect(element).toHaveTextContent('/apps?q=delta')
  })

  it('are the site’s own destinations alone: a page inside one goes when it is left', async () => {
    const view = render(<Router pathname='/apps' place={placeAt('/apps')} />)
    await act(async () => view.rerender(<Router pathname='/apps/one' place={placeAt('/apps/one')} />))
    await act(async () => view.rerender(<Router pathname='/apps/two' place={placeAt('/apps/two')} />))

    expect(pages()).toEqual(['/apps', '/apps/two'])
  })

  it('are alone again after a step back from a page inside one, where nothing about the tab has changed', async () => {
    const apps = placeAt('/apps')
    const view = render(<Router pathname='/apps' place={apps} />)
    await act(async () => view.rerender(<Router pathname='/apps/one' place={placeAt('/apps/one')} />))
    await act(async () => view.rerender(<Router pathname='/apps' place={apps} />))

    expect(pages()).toEqual(['/apps'])
  })

  it('are the same ones in another language, whose address begins with it', async () => {
    const view = render(<Router pathname='/de/apps' place={placeAt('/de/apps')} />)
    await act(async () => view.rerender(<Router pathname='/de/games' place={placeAt('/de/games')} />))

    expect(pages()).toEqual(['/de/apps', '/de/games'])
  })

  it('are four at most, and the one left longest ago goes first', async () => {
    const view = render(<Router pathname='/' place={placeAt('/')} />)
    for (const path of ['/apps', '/games', '/sources', '/', '/search']) {
      await act(async () => view.rerender(<Router pathname={path} place={placeAt(path)} />))
    }
    expect(pages()).toEqual(['/', '/games', '/sources', '/search'])

    await act(async () => view.rerender(<Router pathname='/games' place={placeAt('/games')} />))
    await act(async () => view.rerender(<Router pathname='/apps' place={placeAt('/apps')} />))
    expect(pages()).toEqual(['/', '/games', '/search', '/apps'])
  })
})
