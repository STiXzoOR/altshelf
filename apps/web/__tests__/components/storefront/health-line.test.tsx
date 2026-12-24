import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { HealthLine } from '@/components/storefront/health-line'
import { render } from '../../helpers/render'

/** The quiet line on a page whose source could not be read: what is on it may be old. */
const LINE = 'AltShelf couldn’t read this source since 3 October. Showing what it last said.'

describe('health-line', () => {
  it.each(['degraded', 'unreachable'] as const)('says it of a source that is %s', async (health) => {
    const view = render(<HealthLine health={health} line={LINE} />)

    expect(screen.getByText(LINE)).toBeInTheDocument()
    expect(view.container.querySelector('[data-slot="health-line"]')).toHaveAttribute('data-health', health)
    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })

  it('says nothing of a healthy one', () => {
    expect(render(<HealthLine health='healthy' line={LINE} />).container).toBeEmptyDOMElement()
  })
})
