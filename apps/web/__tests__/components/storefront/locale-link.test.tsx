import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { LocaleLink } from '@/components/storefront/locale-link'
import { render } from '../../helpers/render'

const german = (href: string) => {
  render(
    <LocaleLink href={href} locale='de'>
      Deutsch
    </LocaleLink>
  )

  return screen.getByRole('link', { name: 'Deutsch' })
}

it.each(['/apps/com.rileytestut.Delta', '/sources/stix/news', '/news/stix/delta-1-7'])(
  'asks a crawler not to follow it from %s, whose English address stands for every language',
  (href) => {
    expect(german(href)).toHaveAttribute('rel', 'nofollow')
  }
)

it.each(['/', '/apps', '/sources', '/categories/utilities'])('is an ordinary link on %s', (href) => {
  expect(german(href)).not.toHaveAttribute('rel')
})
