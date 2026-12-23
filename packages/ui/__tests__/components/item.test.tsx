import { renderToStaticMarkup } from 'react-dom/server'
import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle
} from '@altshelf/ui/components/item'

describe('item', () => {
  it('carries its variant and its size for the parts inside it to read', () => {
    const view = render(
      <Item variant='muted' size='sm'>
        Delta
      </Item>
    )

    const item = view.container.querySelector('[data-slot="item"]')
    expect(item).toHaveAttribute('data-variant', 'muted')
    expect(item).toHaveAttribute('data-size', 'sm')
  })

  it('is the link it is given, so a row has no anchor inside an anchor', () => {
    render(
      <Item data-slot='app-row' className='p-2' render={<a href='/apps/delta' className='mine' />}>
        <ItemMedia>icon</ItemMedia>
        <ItemContent>
          <ItemTitle>Delta</ItemTitle>
          <ItemDescription>Emulator</ItemDescription>
        </ItemContent>
        <ItemActions>Get</ItemActions>
      </Item>
    )

    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/apps/delta')
    expect(link).toHaveAttribute('data-slot', 'app-row')
    expect(link).toHaveClass('mine', 'p-2')
    for (const slot of ['item-media', 'item-content', 'item-title', 'item-description', 'item-actions']) {
      expect(link.querySelector(`[data-slot="${slot}"]`)).toBeInTheDocument()
    }
  })

  it('has a group that reads as a list, and a line with a slot of its own', () => {
    render(
      <ItemGroup aria-label='Apps'>
        <ItemSeparator />
      </ItemGroup>
    )

    expect(screen.getByRole('list', { name: 'Apps' })).toHaveAttribute('data-slot', 'item-group')
    expect(screen.getByRole('separator')).toHaveAttribute('data-slot', 'item-separator')
  })

  it('renders on the server, and does not make a client component of whatever renders it', () => {
    const source = readFileSync(join(import.meta.dirname, '../../src/components/item.tsx'), 'utf8')

    expect(renderToStaticMarkup(<Item render={<a href='/apps' />}>Delta</Item>)).toMatch(/^<a [^>]*href="\/apps"/)
    expect(source).not.toContain('use client')
  })
})
