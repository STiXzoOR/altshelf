import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { JsonLd } from '@/components/json-ld'

describe('structured data in a page', () => {
  it('is one script, whatever a publisher called an app', () => {
    const name = '</script><script>alert(1)</script><!--'
    const view = render(<JsonLd data={[{ '@type': 'SoftwareApplication', name }, { '@type': 'BreadcrumbList' }]} />)

    const scripts = view.container.querySelectorAll('script')
    expect(scripts).toHaveLength(1)
    expect(scripts[0]).toHaveAttribute('type', 'application/ld+json')
    expect(scripts[0]?.innerHTML).not.toContain('<')
    expect(JSON.parse(scripts[0]?.textContent ?? '')).toEqual({
      '@context': 'https://schema.org',
      '@graph': [{ '@type': 'SoftwareApplication', name }, { '@type': 'BreadcrumbList' }]
    })
  })
})
