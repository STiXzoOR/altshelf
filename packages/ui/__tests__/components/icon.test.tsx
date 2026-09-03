import { Search01Icon } from '@hugeicons/core-free-icons'
import { render } from '@testing-library/react'
import { expect, it } from 'vitest'
import { Icon } from '@altshelf/ui/components/icon'

it('renders a Hugeicon as an inline svg at the requested size', () => {
  const rendered = render(<Icon icon={Search01Icon} size={18} />)
  const svg = rendered.container.querySelector('svg')
  expect(svg).not.toBeNull()
  expect(svg?.getAttribute('width')).toBe('18')
  expect(svg?.getAttribute('aria-hidden')).toBe('true')
})
