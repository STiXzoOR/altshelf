import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet
} from '@altshelf/ui/components/field'
import { Input } from '@altshelf/ui/components/input'
import { Label } from '@altshelf/ui/components/label'
import { Switch } from '@altshelf/ui/components/switch'

describe('field', () => {
  it('names its control, and a press on the label goes to it', async () => {
    render(
      <Field data-invalid>
        <FieldLabel htmlFor='url'>Source address</FieldLabel>
        <Input id='url' aria-describedby='hint problem' />
        <FieldDescription id='hint'>The feed’s own address.</FieldDescription>
        <FieldError id='problem' errors={[{ message: 'Not an address' }, { message: 'Not an address' }]} />
      </Field>
    )

    await userEvent.click(screen.getByText('Source address'))

    const field = screen.getByRole('textbox', { name: 'Source address' })
    expect(field).toHaveFocus()
    expect(field).toHaveAccessibleDescription('The feed’s own address. Not an address')
    expect(screen.getByRole('alert').textContent).toBe('Not an address')
  })

  it('has a set named by its legend, and a line between two', () => {
    render(
      <FieldSet>
        <FieldLegend>Relationship</FieldLegend>
        <FieldSeparator />
      </FieldSet>
    )

    expect(screen.getByRole('group', { name: 'Relationship' })).toHaveAttribute('data-slot', 'field-set')
    expect(screen.getByRole('separator')).toHaveAttribute('data-slot', 'separator')
  })
})

describe('label', () => {
  it('turns a switch it is for', async () => {
    render(
      <>
        <Label htmlFor='mature'>Show mature content</Label>
        <Switch id='mature' />
      </>
    )

    await userEvent.click(screen.getByText('Show mature content'))

    expect(screen.getByText('Show mature content')).toHaveAttribute('data-slot', 'label')
    expect(screen.getByRole('switch', { name: 'Show mature content' })).toBeChecked()
  })
})
