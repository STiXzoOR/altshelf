'use client'

import { useEffect, useId, useState, useSyncExternalStore } from 'react'
import { Controller, type FieldError as FormFieldError, useForm } from 'react-hook-form'
import { useTranslations } from 'next-intl'
import { Button } from '@altshelf/ui/components/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet
} from '@altshelf/ui/components/field'
import { Input } from '@altshelf/ui/components/input'
import { RadioGroup, RadioGroupItem } from '@altshelf/ui/components/radio-group'
import { Textarea } from '@altshelf/ui/components/textarea'
import { IntentLink } from '@/components/storefront/intent-link'
import { useTyping } from '@/modules/shell/typing'
import { submitResolver } from './check.ts'
import { forgetSent, keepTyped, prefilled, takeOffer, whileSending } from './prefill.ts'
import type { SubmitRefusal, SubmitResult } from './result.ts'
import { REFUSALS, RELATIONSHIPS } from './rules.ts'
import type { SubmitFormValues, SubmitInput } from './schema.ts'

/**
 * The submit form: a URL, an optional handle, a relationship and optional notes, checked by the schema's own rules.
 *
 * The action arrives as a prop rather than being imported, so the page hands in the server action and a test hands
 * in a spy; the form itself never knows where a submission goes. Every label, description and error is tied to its
 * control by id, because shadcn's `Field` draws the box and leaves the association to the caller, and a form whose
 * errors are announced to nobody has not validated anything as far as a screen reader is concerned
 * (`docs/patterns/forms.md`).
 *
 * A refusal keeps the form on screen with the reason above it, since most refusals are fixable by the visitor. A
 * success or a duplicate replaces it: there is nothing further to type, only a link to follow.
 */

interface SubmitFormProps {
  action: (input: SubmitInput) => Promise<SubmitResult>
}

type Outcome =
  | { kind: 'form'; refusal?: SubmitRefusal }
  | { kind: 'success'; url: string }
  | { kind: 'duplicate'; slug: string }

/** The catalogue key for each refusal the action can name. */
const REFUSAL_KEYS: Record<
  SubmitRefusal,
  'declined' | 'pending' | 'unreachable' | 'unparseable' | 'rateLimited' | 'bot' | 'failed'
> = {
  declined: 'declined',
  pending: 'pending',
  unreachable: 'unreachable',
  unparseable: 'unparseable',
  'rate-limited': 'rateLimited',
  bot: 'bot',
  failed: 'failed'
}

const RELATIONSHIP_KEYS = {
  developer: 'relationshipDeveloper',
  community: 'relationshipCommunity',
  found: 'relationshipFound'
} as const

const FIELD_ORDER = ['url', 'handle', 'relationship', 'notes'] as const

type FieldName = (typeof FIELD_ORDER)[number]

const isFieldName = (name: string): name is FieldName => (FIELD_ORDER as readonly string[]).includes(name)

/**
 * `false` during server rendering and hydration, `true` once the client owns the form.
 *
 * react-hook-form resets every registered control to its default value when it takes the field over, so anything
 * typed before hydration is lost. The form says when it is ready as `data-hydrated`, and the end-to-end suite
 * waits for it rather than racing the hydration of a slower engine.
 */
const subscribeToNothing = () => () => {}
const useHydrated = (): boolean =>
  useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false
  )

/** `aria-describedby` for a control: its description always, its error only while it has one. */
const describedBy = (descriptionId: string, errorId: string, error: FormFieldError | undefined): string =>
  error === undefined ? descriptionId : `${descriptionId} ${errorId}`

export function SubmitForm(props: SubmitFormProps) {
  const t = useTranslations('submit')
  const id = useId()
  const hydrated = useHydrated()
  const [outcome, setOutcome] = useState<Outcome>({ kind: 'form' })

  // A link that was shared to the installed app and that AltShelf does not have (`modules/share/shared-link.tsx`), or
  // what was typed here before the dialog closed, which it does at once and without a question.
  const [opened] = useState(prefilled)
  useEffect(takeOffer, [])

  const form = useForm<SubmitFormValues, unknown, SubmitInput>({
    resolver: submitResolver,
    defaultValues: opened
  })
  const errors = form.formState.errors
  /** What is wrong with a field, in the reader's language. Each has one rule, so its name is enough. */
  const wrongWith = (name: FieldName) => (errors[name] === undefined ? [] : [{ message: t(REFUSALS[name]) }])
  useTyping(form.formState.isDirty)

  const subscribe = form.subscribe
  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: (change) => {
          // Only a field's own change has a name. The end of a submission is told here too, after it was forgotten.
          if (change.name !== undefined) {
            keepTyped(change.values)
          }
        }
      }),
    [subscribe]
  )

  const submit = form.handleSubmit(async (values) => {
    // As the tab keeps it, which is not always how it is sent.
    const address = form.getValues('url')
    let result: SubmitResult
    try {
      result = await whileSending(address, () => props.action(values))
    } catch {
      // The action itself failed — the server threw, or the network dropped. There is nothing more specific to
      // say than that, and the form stays so the visitor can try again.
      setOutcome({ kind: 'form', refusal: 'failed' })
      return
    }

    if (result.ok) {
      forgetSent(address)
      setOutcome({ kind: 'success', url: result.url })
      return
    }
    if (result.reason === 'duplicate') {
      forgetSent(address)
      setOutcome({ kind: 'duplicate', slug: result.slug })
      return
    }
    if (result.reason === 'invalid') {
      // The server's schema has the same rules and disagreed, which means the browser's copy is stale or bypassed.
      // Its verdict lands on the same controls, and focus goes where the first one is.
      for (const [name, messages] of Object.entries(result.errors)) {
        const message = messages[0]
        if (isFieldName(name) && message !== undefined) {
          form.setError(name, { type: 'server', message })
        }
      }
      const first = FIELD_ORDER.find((name) => name in result.errors)
      if (first !== undefined) {
        form.setFocus(first)
      }
      setOutcome({ kind: 'form' })
      return
    }
    if (result.reason === 'pending') {
      // It is waiting for a maintainer already, so there is nothing left to send.
      forgetSent(address)
    }
    setOutcome({ kind: 'form', refusal: result.reason })
  })

  if (outcome.kind === 'success') {
    return (
      <div data-slot='submit-success' className='flex flex-col gap-3 rounded-2xl bg-card p-6'>
        <h2 className='text-lg font-semibold'>{t('successTitle')}</h2>
        <p className='text-muted-foreground'>{t('successBody')}</p>
        <a href={outcome.url} className='self-start font-medium text-primary hover:underline'>
          {t('successLink')}
        </a>
      </div>
    )
  }

  if (outcome.kind === 'duplicate') {
    return (
      <div data-slot='submit-duplicate' className='flex flex-col gap-3 rounded-2xl bg-card p-6'>
        <h2 className='text-lg font-semibold'>{t('duplicateTitle')}</h2>
        <IntentLink href={`/sources/${outcome.slug}`} className='self-start font-medium text-primary hover:underline'>
          {t('duplicateLink')}
        </IntentLink>
      </div>
    )
  }

  const urlId = `${id}-url`
  const handleId = `${id}-handle`
  const relationshipId = `${id}-relationship`
  const notesId = `${id}-notes`

  return (
    <form
      data-slot='submit-form'
      data-hydrated={hydrated ? '' : undefined}
      onSubmit={submit}
      noValidate
      // Its errors are in the label colour: the dialog around it is glass, on which red is far short of AA as a word. The
      // field's own edge is red.
      className='flex flex-col gap-6 **:data-[slot=field]:text-foreground **:data-[slot=field-error]:text-foreground'
    >
      {outcome.refusal === undefined ? null : (
        <p role='alert' className='rounded-2xl bg-destructive/10 px-4 py-3 text-sm'>
          {t(REFUSAL_KEYS[outcome.refusal])}
        </p>
      )}

      <FieldGroup>
        <Field data-invalid={errors.url !== undefined}>
          <FieldLabel htmlFor={urlId}>{t('urlLabel')}</FieldLabel>
          <Input
            id={urlId}
            type='url'
            inputMode='url'
            autoComplete='off'
            spellCheck={false}
            aria-invalid={errors.url !== undefined}
            aria-describedby={describedBy(`${urlId}-description`, `${urlId}-error`, errors.url)}
            {...form.register('url')}
          />
          <FieldDescription id={`${urlId}-description`}>{t('urlDescription')}</FieldDescription>
          <FieldError id={`${urlId}-error`} errors={wrongWith('url')} />
        </Field>

        <Field data-invalid={errors.handle !== undefined}>
          <FieldLabel htmlFor={handleId}>{t('handleLabel')}</FieldLabel>
          <Input
            id={handleId}
            autoComplete='username'
            autoCapitalize='none'
            spellCheck={false}
            aria-invalid={errors.handle !== undefined}
            aria-describedby={describedBy(`${handleId}-description`, `${handleId}-error`, errors.handle)}
            {...form.register('handle')}
          />
          <FieldDescription id={`${handleId}-description`}>{t('handleDescription')}</FieldDescription>
          <FieldError id={`${handleId}-error`} errors={wrongWith('handle')} />
        </Field>

        <Controller
          control={form.control}
          name='relationship'
          render={(state) => (
            <FieldSet data-invalid={state.fieldState.invalid}>
              <FieldLegend id={`${relationshipId}-legend`} variant='label'>
                {t('relationshipLabel')}
              </FieldLegend>
              <RadioGroup
                aria-labelledby={`${relationshipId}-legend`}
                aria-invalid={state.fieldState.invalid}
                aria-describedby={state.fieldState.invalid ? `${relationshipId}-error` : undefined}
                name={state.field.name}
                value={state.field.value ?? ''}
                onValueChange={(value) => state.field.onChange(value)}
                onBlur={state.field.onBlur}
                ref={state.field.ref}
              >
                {RELATIONSHIPS.map((relationship) => (
                  <Field key={relationship} orientation='horizontal'>
                    <RadioGroupItem id={`${relationshipId}-${relationship}`} value={relationship} />
                    <FieldLabel htmlFor={`${relationshipId}-${relationship}`} className='font-normal'>
                      {t(RELATIONSHIP_KEYS[relationship])}
                    </FieldLabel>
                  </Field>
                ))}
              </RadioGroup>
              <FieldError id={`${relationshipId}-error`} errors={wrongWith('relationship')} />
            </FieldSet>
          )}
        />

        <Field data-invalid={errors.notes !== undefined}>
          <FieldLabel htmlFor={notesId}>{t('notesLabel')}</FieldLabel>
          <Textarea
            id={notesId}
            rows={4}
            maxLength={500}
            aria-invalid={errors.notes !== undefined}
            aria-describedby={describedBy(`${notesId}-description`, `${notesId}-error`, errors.notes)}
            {...form.register('notes')}
          />
          <FieldDescription id={`${notesId}-description`}>{t('notesDescription')}</FieldDescription>
          <FieldError id={`${notesId}-error`} errors={wrongWith('notes')} />
        </Field>
      </FieldGroup>

      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <p className='text-sm text-muted-foreground'>{t('reviewNote')}</p>
        <Button type='submit' disabled={form.formState.isSubmitting} aria-busy={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? t('submitting') : t('submit')}
        </Button>
      </div>
    </form>
  )
}
