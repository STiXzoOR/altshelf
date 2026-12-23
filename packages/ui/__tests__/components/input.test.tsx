import * as React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Input } from '@altshelf/ui/components/input'

describe('input', () => {
  it('is a native field with the name and the hints it was given', () => {
    render(<Input aria-label='Address' type='url' inputMode='url' autoComplete='off' spellCheck={false} name='url' />)

    const field = screen.getByRole('textbox', { name: 'Address' })
    expect(field).toHaveAttribute('data-slot', 'input')
    expect(field).toHaveAttribute('type', 'url')
    expect(field).toHaveAttribute('inputmode', 'url')
    expect(field).toHaveAttribute('autocomplete', 'off')
    expect(field).toHaveAttribute('name', 'url')
  })

  it('hands every keystroke to the caller', async () => {
    const onChange = vi.fn()
    render(<Input aria-label='Search' onChange={(event) => onChange(event.target.value)} />)

    await userEvent.type(screen.getByRole('textbox'), 'del')

    expect(onChange.mock.calls.map(([value]) => value)).toEqual(['d', 'de', 'del'])
  })

  it('shows the value it is controlled with', async () => {
    function Upper() {
      const [value, setValue] = React.useState('')
      return <Input aria-label='Code' value={value} onChange={(event) => setValue(event.target.value.toUpperCase())} />
    }
    render(<Upper />)

    await userEvent.type(screen.getByRole('textbox'), 'ab')

    expect(screen.getByRole('textbox')).toHaveValue('AB')
  })

  it('gives its ref the field itself, which a form library writes to', () => {
    const ref = React.createRef<HTMLInputElement>()
    render(<Input aria-label='Handle' ref={ref} />)
    ref.current!.value = 'stix'

    expect(screen.getByRole('textbox')).toHaveValue('stix')
  })

  it('says when it is disabled or wrong', () => {
    render(<Input aria-label='Handle' disabled aria-invalid aria-describedby='why' />)

    const field = screen.getByRole('textbox')
    expect(field).toBeDisabled()
    expect(field).toBeInvalid()
    expect(field).toHaveAttribute('aria-describedby', 'why')
  })
})
