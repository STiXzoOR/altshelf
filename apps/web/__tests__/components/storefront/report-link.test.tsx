import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { ReportLink } from '@/components/storefront/report-link'
import { render } from '../../helpers/render'

/** How somebody tells us a source is wrong. */

describe('report-link', () => {
  it('is a link, because it goes somewhere', () => {
    // It opens an issue on another site. A button would promise something happens here.
    render(<ReportLink href='https://example.invalid/report' label='Report this source' />)

    const link = screen.getByRole('link', { name: 'Report this source' })

    expect(link).toHaveAttribute('href', 'https://example.invalid/report')
  })

  it('opens the outside destination safely', () => {
    render(<ReportLink href='https://example.invalid/report' label='Report this source' />)

    expect(screen.getByRole('link')).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('has no axe violations', async () => {
    const view = render(<ReportLink href='https://example.invalid/report' label='Report this source' />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
