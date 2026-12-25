import { renderToStaticMarkup } from 'react-dom/server'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { Button, buttonVariants } from '@altshelf/ui/components/button'

/**
 * The App Store's pill (spec §20.6), as `buttonVariants` draws it.
 *
 * `apps.apple.com`'s `.get-button` is the one control the storefront presses most, and its four variants are the
 * whole vocabulary of a pill on a page, on a card and on artwork. The class strings are asserted rather than a
 * render, because what the pill *is* — which ground, which alphas, which transition — is decided here and read by
 * every storefront component through `buttonVariants`.
 */

const classes = (options: Parameters<typeof buttonVariants>[0]): string[] => buttonVariants(options).split(/\s+/)

describe('the pill', () => {
  it('is the key colour as words on 12 % of itself, 16 under the pointer, 14 pressed', () => {
    const pill = classes({ variant: 'pill', size: 'pill' })

    for (const expected of [
      'rounded-full',
      'text-primary',
      'font-bold',
      'bg-primary/12',
      'hover:bg-primary/16',
      'active:bg-primary/14'
    ]) {
      expect(pill).toContain(expected)
    }
  })

  it('is stronger in dark, where the mint reads lighter: 17, 21 and 19 %', () => {
    const pill = classes({ variant: 'pill', size: 'pill' })

    for (const expected of ['dark:bg-primary/17', 'dark:hover:bg-primary/21', 'dark:active:bg-primary/19']) {
      expect(pill).toContain(expected)
    }
  })

  it('is 30px tall, 28 on a desktop, never narrower than 72, with its word at 15px on every device', () => {
    const pill = classes({ variant: 'pill', size: 'pill' })

    for (const expected of ['h-7.5', 'desktop:h-7', 'min-w-18', 'px-4', 'text-body']) {
      expect(pill).toContain(expected)
    }
    // `text-headline` is 13 on a desktop.
    expect(pill).not.toContain('text-headline')
  })

  it('answers a finger 8px beyond what is drawn, which is 44 at least', () => {
    const pill = classes({ variant: 'pill', size: 'pill' })

    for (const expected of ['relative', 'after:absolute', 'after:-inset-2']) {
      expect(pill).toContain(expected)
    }
  })

  it('is set in sentence case at every width, as the web pill is', () => {
    const pill = classes({ variant: 'pill', size: 'pill' })

    expect(pill).not.toContain('uppercase')
    expect(pill).not.toContain('sm:normal-case')
  })

  it('changes only its ground, in 150ms, and 200 under the pointer', () => {
    const pill = classes({ variant: 'pill', size: 'pill' })

    for (const expected of ['transition-[background-color]', 'duration-150', 'hover:duration-200', 'ease-out']) {
      expect(pill).toContain(expected)
    }
  })

  it('comes in one size, and there is no smaller one', () => {
    // @ts-expect-error — the size is gone
    expect(buttonVariants({ size: 'pill-sm' })).not.toContain('text-subhead')
  })
})

describe('the other pills', () => {
  it('filled is the key colour under white, three per cent darker under the pointer, six pressed', () => {
    const filled = classes({ variant: 'filled', size: 'pill' })

    for (const expected of [
      'rounded-full',
      'bg-primary',
      'text-primary-foreground',
      'hover:bg-[color-mix(in_srgb,var(--primary),black_3%)]',
      'active:bg-[color-mix(in_srgb,var(--primary),black_6%)]'
    ]) {
      expect(filled).toContain(expected)
    }
  })

  it('glass is clear glass under white words, for artwork, and brightens under the pointer', () => {
    const glass = classes({ variant: 'glass', size: 'pill' })

    for (const expected of [
      'rounded-full',
      'font-bold',
      'text-white',
      'material-clear',
      'transition-[filter]',
      'hover:brightness-110',
      'active:brightness-95'
    ]) {
      expect(glass).toContain(expected)
    }
    // The fill is the material's: a ground of the button's own would sit under it and thicken it.
    expect(glass).not.toContain('bg-white/25')
  })

  it('tinted is the key colour as glass, for the primary action', () => {
    const tinted = classes({ variant: 'tinted' })

    for (const expected of [
      'rounded-full',
      'font-semibold',
      'material-tinted',
      'transition-[filter]',
      'hover:brightness-105',
      'active:brightness-95'
    ]) {
      expect(tinted).toContain(expected)
    }
  })
})

describe('what no button does any more', () => {
  it('translates nothing on press — the App Store presses are a darker ground', () => {
    for (const variant of ['default', 'outline', 'pill', 'filled', 'glass', 'tinted'] as const) {
      expect(buttonVariants({ variant })).not.toContain('translate-y-px')
    }
  })

  it('has no tint outline: nothing draws it', () => {
    // @ts-expect-error — the variant is gone
    expect(buttonVariants({ variant: 'tint-outline' })).not.toContain('border-tint-foreground/40')
  })

  it('has no pill for a bare tint or for light artwork: clear glass is the one control on a publisher’s colour', () => {
    // @ts-expect-error — the variant is gone
    expect(buttonVariants({ variant: 'tint' })).not.toContain('bg-tint-foreground')
    // @ts-expect-error — the variant is gone
    expect(buttonVariants({ variant: 'dark' })).not.toContain('bg-black/25')
  })
})

/**
 * What the button promises whichever primitive is underneath. These passed on Base UI before the move to UI SDK
 * (ADR 0049), so a failure here is a behaviour that changed.
 */
describe('the control', () => {
  it('is a button that submits nothing unless it is asked to', () => {
    render(<Button>Get</Button>)

    const button = screen.getByRole('button', { name: 'Get' })
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toHaveAttribute('data-slot', 'button')
  })

  it('submits its form when it is the submit button', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <Button type='submit'>Send</Button>
      </form>
    )

    await userEvent.click(screen.getByRole('button', { name: 'Send' }))

    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('is pressed by the pointer, by Enter and by Space', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Get</Button>)

    await userEvent.click(screen.getByRole('button', { name: 'Get' }))
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard(' ')

    expect(onClick).toHaveBeenCalledTimes(3)
  })

  it('does nothing while it is disabled, and is skipped by Tab', async () => {
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Get
      </Button>
    )

    const button = screen.getByRole('button', { name: 'Get' })
    button.click()
    await userEvent.tab()

    expect(onClick).not.toHaveBeenCalled()
    expect(button).toBeDisabled()
    expect(button).not.toHaveFocus()
  })

  it('becomes the link it is given, with its own classes and name', () => {
    render(
      <Button variant='pill' render={<a href='/apps' className='mine' />}>
        Browse
      </Button>
    )

    const link = screen.getByText('Browse')
    expect(link.tagName).toBe('A')
    expect(link).toHaveAttribute('href', '/apps')
    expect(link).toHaveAttribute('data-slot', 'button')
    expect(link).toHaveClass('mine', 'rounded-full')
  })

  it('lets a caller’s class win over its own', () => {
    render(<Button className='h-12'>Get</Button>)

    expect(screen.getByRole('button')).toHaveClass('h-12')
    expect(screen.getByRole('button')).not.toHaveClass('h-9')
  })

  it('renders on the server, and does not make a client component of whatever renders it', () => {
    const source = readFileSync(join(import.meta.dirname, '../../src/components/button.tsx'), 'utf8')

    expect(renderToStaticMarkup(<Button>Get</Button>)).toMatch(/^<button[^>]*data-slot="button"[^>]*>Get<\/button>$/)
    expect(source).not.toContain('use client')
  })
})
