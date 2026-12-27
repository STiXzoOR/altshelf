import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CARRIERS, DELTA, DOLPHIN } from '@altshelf/constants/test-support/catalog'
import { SidebarProvider } from '@altshelf/ui/components/sidebar'
import { GetButton } from '@/components/storefront/get-flow'
import { LeftOutLine, type LeftOutLineProps } from '@/components/storefront/left-out-line'
import { NotForYourStore } from '@/components/storefront/not-for-your-store'
import { SidebarSettingsRow } from '@/components/storefront/sidebar'
import { StoreMenu } from '@/components/storefront/store-menu'
import { Settings } from '@/modules/shell/settings'
import { StorePill } from '@/modules/shell/store-pill'
import { useReturnedFocus } from '@/modules/shell/switch-focus'
import { useStoreOptions } from '@/modules/shell/use-store-options'
import { appTarget, resolvedApp } from '@/modules/storefront/get-links'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  useRouter: () => ({ refresh: vi.fn() })
}))
vi.mock('@/lib/open-link', () => ({ openLink: vi.fn<(href: string) => void>() }))

/**
 * A choice of store brings the same address as another page (ADR 0048), with every control made again. The reader is put
 * back on the one they chose from. Here the page is taken away and rendered again, as the router does.
 */
function Page() {
  useReturnedFocus()
  return (
    <SidebarProvider>
      <StoreMenu label='Store' options={useStoreOptions()} failed='Couldn’t load this.' />
      <Settings trigger={<SidebarSettingsRow label='Settings' />} />
      <StorePill />
    </SidebarProvider>
  )
}

/** A page gives the focus back in its first frame. */
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)

beforeEach(() => {
  document.cookie = 'altshelf-store=; path=/; max-age=0'
  window.history.replaceState({}, '', '/')
  stubMatchMediaAtWidth(1280)
  // jsdom lays nothing out, so everything on the page counts as drawn.
  Element.prototype.checkVisibility = () => true
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
  Reflect.deleteProperty(Element.prototype, 'checkVisibility')
})

interface AppsProps {
  left?: LeftOutLineProps['stores']
}

describe('the focus after a store switch', () => {
  it('returns to the pill, which a phone makes twice as it learns its width', async () => {
    stubMatchMediaAtWidth(390)
    const user = userEvent.setup()
    const page = render(<Page />)
    await user.click(slot('store-picker-button')!)
    await user.click(await screen.findByRole('radio', { name: 'AltStore Classic' }))
    page.unmount()
    render(<Page />)

    await waitFor(() => expect(slot('store-picker-button')).toHaveFocus())
  })

  it('returns to the line under a list whose switch was pressed, or to the list once nothing is left out', async () => {
    const user = userEvent.setup()
    const every = { id: 'all', name: 'Every store', switchLabel: 'Show every store' } as const
    const pal = { id: 'pal', name: 'AltStore PAL', switchLabel: 'Switch to AltStore PAL' } as const
    function Apps(props: AppsProps) {
      useReturnedFocus()
      return (
        <>
          <GetButton target={appTarget(DELTA)} label='Get' />
          <section data-slot='source-apps' aria-label='Apps' tabIndex={-1}>
            {props.left === undefined ? null : <LeftOutLine line='2 more' stores={props.left} />}
          </section>
        </>
      )
    }
    // The page that comes starts at its top, and what was pressed stood under a list.
    const shown = vi.fn<(this: Element, options?: boolean | ScrollIntoViewOptions) => void>()
    Element.prototype.scrollIntoView = shown
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 2000, 100, 30))
    const first = render(<Apps left={[pal, every]} />)
    await user.click(screen.getByRole('button', { name: 'Switch to AltStore PAL' }))
    first.unmount()
    const second = render(<Apps left={[every]} />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Show every store' })).toHaveFocus())
    expect(shown).toHaveBeenLastCalledWith({ block: 'center' })

    await user.click(screen.getByRole('button', { name: 'Show every store' }))
    second.unmount()
    render(<Apps />)
    await waitFor(() => expect(screen.getByRole('region', { name: 'Apps' })).toHaveFocus())
    expect(shown).toHaveBeenLastCalledWith({ block: 'start' })
    expect(shown).toHaveBeenCalledTimes(2)
  })

  it('returns to the button of the settings, where the picker was opened in them', async () => {
    const user = userEvent.setup()
    const page = render(<Page />)
    await user.click(slot('sidebar-settings-row')!)
    const settings = within(await screen.findByRole('dialog', { name: 'Settings' }))
    await user.click(settings.getByRole('button', { name: 'Store: Every store' }))
    await user.click(await screen.findByRole('radio', { name: 'AltStore Classic' }))
    page.unmount()
    render(<Page />)

    await waitFor(() => expect(slot('sidebar-settings-row')).toHaveFocus())
  })

  it('returns to the pill from the settings that were opened in its sheet, which is closed now', async () => {
    const user = userEvent.setup()
    const page = render(<Page />)
    await user.click(slot('store-picker-button')!)
    const picker = within(await screen.findByRole('dialog', { name: 'Get opens' }))
    await user.click(picker.getByRole('button', { name: 'Settings' }))
    const settings = within(await screen.findByRole('dialog', { name: 'Settings' }))
    await user.click(settings.getByRole('button', { name: 'Store: Every store' }))
    await user.click((await screen.findAllByRole('radio', { name: 'AltStore Classic' })).at(-1)!)
    page.unmount()
    render(<Page />)

    await waitFor(() => expect(slot('store-picker-button')).toHaveFocus())
  })

  it('returns to the switcher of a sidebar', async () => {
    const user = userEvent.setup()
    const page = render(<Page />)
    await user.click(slot('store-menu-trigger')!)
    await user.click(await screen.findByRole('menuitemradio', { name: 'Classic' }))
    page.unmount()
    render(<Page />)

    await waitFor(() => expect(slot('store-menu-trigger')).toHaveFocus())
  })

  it('returns to the row whose Get the store was chosen from, and not to the first Get of the page', async () => {
    stubMatchMediaAtWidth(390)
    const resolved = resolvedApp(DOLPHIN.app, '/apps/dolphin', CARRIERS)
    const rows = (
      <>
        <GetButton target={appTarget(DELTA)} resolved={resolvedApp(DELTA.app, '/apps/delta', CARRIERS)} label='Get' />
        <GetButton target={appTarget(DOLPHIN)} resolved={resolved} label='Get' />
        <Page />
      </>
    )
    const name = `Get ${DOLPHIN.app.name}`
    const user = userEvent.setup()
    const page = render(rows)
    await user.click(screen.getByRole('button', { name }))
    await user.click(await screen.findByRole('link', { name: 'Open in AltStore Classic' }))
    page.unmount()
    render(rows)

    await waitFor(() => expect(screen.getByRole('button', { name })).toHaveFocus())
  })

  it('goes to the Get that takes the place of the switch it was made with', async () => {
    const store = { id: 'classic', name: 'AltStore Classic', switchLabel: 'Switch to AltStore Classic' } as const
    const user = userEvent.setup()
    const page = render(
      <>
        <NotForYourStore line='Not available on AltStore PAL' stores={[store]} />
        <Page />
      </>
    )
    // This page looks for a place to give back in its own first frame.
    await frame()
    await user.click(screen.getByRole('button', { name: 'Switch to AltStore Classic' }))
    page.unmount()
    render(
      <>
        <GetButton target={appTarget(DELTA)} label='Get' />
        <Page />
      </>
    )

    await waitFor(() => expect(screen.getByRole('button', { name: 'Get Delta' })).toHaveFocus())
  })

  it('scrolls nothing: a reader who has read on meanwhile is not pulled back up', async () => {
    const user = userEvent.setup()
    const page = render(<Page />)
    await user.click(slot('store-menu-trigger')!)
    await user.click(await screen.findByRole('menuitemradio', { name: 'Classic' }))
    page.unmount()
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    render(<Page />)

    await waitFor(() => expect(slot('store-menu-trigger')).toHaveFocus())
    expect(focus).toHaveBeenCalledWith(expect.objectContaining({ preventScroll: true }))
    focus.mockRestore()
  })

  it('is for that one page: not a later one, and not another address', async () => {
    const user = userEvent.setup()
    const choose = async (store: string) => {
      const page = render(<Page />)
      await user.click(slot('store-menu-trigger')!)
      await user.click(await screen.findByRole('menuitemradio', { name: store }))
      page.unmount()
    }

    await choose('Classic')
    const next = render(<Page />)
    await frame()
    next.unmount()
    const later = render(<Page />)
    await frame()
    expect(document.body).toHaveFocus()
    later.unmount()

    await choose('PAL')
    window.history.replaceState({}, '', '/apps')
    render(<Page />)
    await frame()
    expect(document.body).toHaveFocus()
  })
})
