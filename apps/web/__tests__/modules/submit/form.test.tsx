import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { whenNotTyping } from '@/modules/shell/typing'
import { SubmitForm } from '@/modules/submit/form'
import type { SubmitResult } from '@/modules/submit/result'
import type { SubmitInput } from '@/modules/submit/schema'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

const actionSpy = vi.fn<(input: SubmitInput) => Promise<SubmitResult>>()

const givenAction = (result: SubmitResult) => {
  actionSpy.mockResolvedValue(result)
}

const user = userEvent.setup()

async function submitValid() {
  await user.type(screen.getByLabelText('Source URL'), 'https://example.com/source.json')
  await user.click(screen.getByRole('radio', { name: /I publish it/i }))
  await user.click(screen.getByRole('button', { name: 'Submit' }))
}

beforeEach(() => {
  sessionStorage.clear()
  stubMatchMediaAtWidth(1280)
  actionSpy.mockReset()
  givenAction({ ok: true, url: 'https://github.com/STiXzoOR/altshelf/pull/1' })
})

afterEach(() => {
  vi.restoreAllMocks()
  document.documentElement.classList.remove('dark')
})

describe('the submit form', () => {
  it('associates every label, description and error with its control', async () => {
    render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Source URL')).toHaveAccessibleDescription(/HTTPS address/)
    await user.type(screen.getByLabelText('Source URL'), 'not a url')
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(screen.getByLabelText('Source URL')).toHaveAccessibleDescription(/must be an HTTPS address/)
    expect(screen.getByLabelText('Source URL')).toHaveAttribute('aria-invalid', 'true')
  })

  it('marks itself hydrated once the client owns it, which is what the end-to-end suite waits for', () => {
    const view = render(<SubmitForm action={actionSpy} />)
    expect(view.container.querySelector('form')).toHaveAttribute('data-hydrated')
  })

  it('holds back what would bring its page again, from the first letter until it has gone', async () => {
    const bring = vi.fn()
    const view = render(<SubmitForm action={actionSpy} />)
    whenNotTyping(bring)
    expect(bring).toHaveBeenCalledOnce()

    await user.type(screen.getByLabelText('Source URL'), 'h')
    whenNotTyping(bring)
    await user.clear(screen.getByLabelText('Source URL'))
    expect(bring).toHaveBeenCalledOnce()

    view.unmount()
    expect(bring).toHaveBeenCalledTimes(2)
  })

  it('validates in the browser with the same schema the action uses', async () => {
    render(<SubmitForm action={actionSpy} />)
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(actionSpy).not.toHaveBeenCalled()
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
  })

  it('moves focus to the first invalid field, so a keyboard user lands on what to fix', async () => {
    render(<SubmitForm action={actionSpy} />)
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(screen.getByLabelText('Source URL')).toHaveFocus()
  })

  it('says what is wrong with each field on that field, and clears it once it is right', async () => {
    render(<SubmitForm action={actionSpy} />)
    const url = screen.getByLabelText('Source URL')
    const handle = screen.getByLabelText(/GitHub/)
    await user.type(url, 'http://example.com/source.json')
    await user.type(handle, '@octocat')
    await user.click(screen.getByRole('button', { name: 'Submit' }))

    expect(url).toHaveAccessibleDescription(/must be an HTTPS address, like https:\/\/example\.com\/source\.json/)
    expect(handle).toHaveAccessibleDescription(/must be a GitHub username on its own, without @ or a link/)
    expect(screen.getByRole('radiogroup')).toHaveAccessibleDescription('Choose one.')

    await user.clear(handle)
    expect(handle).toHaveAttribute('aria-invalid', 'false')
    expect(url).toHaveAttribute('aria-invalid', 'true')
  })

  it('moves focus past what is right, to the first field that is not', async () => {
    render(<SubmitForm action={actionSpy} />)
    await user.type(screen.getByLabelText('Source URL'), 'https://example.com/source.json')
    await user.type(screen.getByLabelText(/GitHub/), '@octocat')
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(screen.getByLabelText(/GitHub/)).toHaveFocus()
    expect(actionSpy).not.toHaveBeenCalled()
  })

  it('sends the action what the schema parsed — an untouched optional field arrives absent', async () => {
    render(<SubmitForm action={actionSpy} />)
    await submitValid()
    expect(actionSpy).toHaveBeenCalledWith({
      url: 'https://example.com/source.json',
      relationship: 'developer',
      handle: undefined,
      notes: undefined
    })
  })

  it('shows the pull request as a link when the action succeeds', async () => {
    givenAction({ ok: true, url: 'https://github.com/STiXzoOR/altshelf/pull/99' })
    render(<SubmitForm action={actionSpy} />)
    await submitValid()
    expect(screen.getByRole('link', { name: /review/i })).toHaveAttribute('href', expect.stringContaining('/pull/99'))
    expect(screen.queryByRole('button', { name: 'Submit' })).not.toBeInTheDocument()
  })

  it('says what to do when the source is already here, rather than showing an error', async () => {
    givenAction({ ok: false, reason: 'duplicate', slug: 'stix' })
    render(<SubmitForm action={actionSpy} />)
    await submitValid()
    expect(screen.getByRole('link', { name: /already on AltShelf/i })).toHaveAttribute('href', '/sources/stix')
  })

  it.each([
    ['declined', /declined/i],
    ['pending', /waiting for review/i],
    ['unreachable', /could not be fetched/i],
    ['unparseable', /not .*a source feed/i],
    ['rate-limited', /try again/i],
    ['bot', /refused/i],
    ['failed', /went wrong/i]
  ] as const)(
    'explains a %s refusal in words and keeps the form so the visitor can try again',
    async (reason, words) => {
      givenAction({ ok: false, reason })
      render(<SubmitForm action={actionSpy} />)
      await submitValid()
      expect(screen.getByRole('alert').textContent).toMatch(words)
      expect(screen.getByRole('button', { name: 'Submit' })).toBeInTheDocument()
    }
  )

  it('shows the failed state when the action itself rejects, rather than leaving the visitor waiting', async () => {
    actionSpy.mockRejectedValue(new Error('the server threw'))
    render(<SubmitForm action={actionSpy} />)
    await submitValid()
    expect(screen.getByRole('alert').textContent).toMatch(/went wrong/i)
    expect(screen.getByRole('button', { name: 'Submit' })).toBeInTheDocument()
  })

  it('puts the action’s field errors on the fields, since the server is the last word', async () => {
    givenAction({ ok: false, reason: 'invalid', errors: { url: ['urlInvalid'] } })
    render(<SubmitForm action={actionSpy} />)
    await submitValid()
    expect(screen.getByLabelText('Source URL')).toHaveAccessibleDescription(/must be an HTTPS address/)
  })

  it('writes no red word on the dialog’s glass, where red falls short of AA: the field’s own edge is red', async () => {
    render(<SubmitForm action={actionSpy} />)
    await user.click(screen.getByRole('button', { name: 'Submit' }))

    expect(document.querySelector('[data-slot="submit-form"]')).toHaveClass(
      '**:data-[slot=field]:text-foreground',
      '**:data-[slot=field-error]:text-foreground'
    )
    expect(screen.getByLabelText('Source URL')).toHaveAttribute('aria-invalid', 'true')
  })

  it('stands its outcome on a solid card, whose link is in the key colour', async () => {
    render(<SubmitForm action={actionSpy} />)
    await submitValid()
    await screen.findByRole('link')

    expect(document.querySelector('[data-slot="submit-success"]')).toHaveClass('bg-card')
  })

  it('has no axe violations in either scheme', async () => {
    for (const scheme of ['light', 'dark'] as const) {
      document.documentElement.classList.toggle('dark', scheme === 'dark')
      const view = render(<SubmitForm action={actionSpy} />)
      const results = await axe(view.container)
      expect(
        results.violations.map((violation) => violation.id),
        scheme
      ).toEqual([])
      view.unmount()
    }
  })
})

describe('the submit form after a link was shared to the app', () => {
  it('has the address in it, and has it still when it was closed before a key was pressed', () => {
    sessionStorage.setItem('altshelf-submit-url', 'https://example.com/apps.json')
    const first = render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Source URL')).toHaveValue('https://example.com/apps.json')
    expect(actionSpy).not.toHaveBeenCalled()
    first.unmount()

    render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Source URL')).toHaveValue('https://example.com/apps.json')
  })

  it('takes it once: what the reader writes over it stays', async () => {
    sessionStorage.setItem('altshelf-submit-url', 'https://example.com/apps.json')
    const first = render(<SubmitForm action={actionSpy} />)
    await user.clear(screen.getByLabelText('Source URL'))
    await user.type(screen.getByLabelText('Source URL'), 'https://example.com/mine.json')
    first.unmount()

    render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Source URL')).toHaveValue('https://example.com/mine.json')
  })
})

describe('what the reader typed, when the form is opened again in the same tab', () => {
  const fill = async () => {
    await user.type(screen.getByLabelText('Source URL'), 'https://example.com/source.json')
    await user.type(screen.getByLabelText('GitHub username'), 'octocat')
    await user.click(screen.getByRole('radio', { name: 'I found it' }))
    await user.type(screen.getByLabelText('Notes'), 'Kept current.')
  }

  it('is there again', async () => {
    const first = render(<SubmitForm action={actionSpy} />)
    await fill()
    first.unmount()

    render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Source URL')).toHaveValue('https://example.com/source.json')
    expect(screen.getByLabelText('GitHub username')).toHaveValue('octocat')
    expect(screen.getByRole('radio', { name: 'I found it' })).toBeChecked()
    expect(screen.getByLabelText('Notes')).toHaveValue('Kept current.')
  })

  it('is forgotten once it was submitted, and not where that was refused', async () => {
    givenAction({ ok: false, reason: 'unreachable' })
    const refused = render(<SubmitForm action={actionSpy} />)
    await fill()
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    await screen.findByRole('alert')
    refused.unmount()

    givenAction({ ok: true, url: 'https://github.com/STiXzoOR/altshelf/pull/1' })
    const again = render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Notes')).toHaveValue('Kept current.')
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    await screen.findByText('Thanks. A maintainer will review it.')
    again.unmount()

    render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Source URL')).toHaveValue('')
    expect(screen.getByLabelText('GitHub username')).toHaveValue('')
    expect(screen.getByLabelText('Notes')).toHaveValue('')
  })

  it('is forgotten where the source is listed already, because nothing of it is left to send', async () => {
    givenAction({ ok: false, reason: 'duplicate', slug: 'delta' })
    const first = render(<SubmitForm action={actionSpy} />)
    await fill()
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    await waitFor(() => expect(document.querySelector('[data-slot="submit-duplicate"]')).toBeInTheDocument())
    first.unmount()

    render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Source URL')).toHaveValue('')
  })

  it('is forgotten where the source is waiting for review already', async () => {
    givenAction({ ok: false, reason: 'pending' })
    const first = render(<SubmitForm action={actionSpy} />)
    await fill()
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    await screen.findByRole('alert')
    first.unmount()

    render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Source URL')).toHaveValue('')
    expect(screen.getByLabelText('Notes')).toHaveValue('')
  })

  it('gives way to an address from elsewhere, whose notes are still to be written', async () => {
    const first = render(<SubmitForm action={actionSpy} />)
    await fill()
    first.unmount()

    sessionStorage.setItem('altshelf-submit-url', 'https://example.com/other.json')
    const offered = render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Source URL')).toHaveValue('https://example.com/other.json')
    expect(screen.getByLabelText('Notes')).toHaveValue('')
    expect(screen.getByRole('radio', { name: 'I found it' })).not.toBeChecked()
    // Who the reader is has not changed.
    expect(screen.getByLabelText('GitHub username')).toHaveValue('octocat')
    offered.unmount()

    render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Notes')).toHaveValue('')
  })

  it('gives way for good: the address from elsewhere is there when the form was closed at once', async () => {
    const first = render(<SubmitForm action={actionSpy} />)
    await fill()
    first.unmount()

    sessionStorage.setItem('altshelf-submit-url', 'https://example.com/other.json')
    render(<SubmitForm action={actionSpy} />).unmount()

    render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Source URL')).toHaveValue('https://example.com/other.json')
    expect(screen.getByLabelText('GitHub username')).toHaveValue('octocat')
    expect(screen.getByLabelText('Notes')).toHaveValue('')
  })

  it('opens empty where what is stored cannot be read', () => {
    for (const stored of ['not json', 'null', '{"url":1,"notes":[],"relationship":"owner"}']) {
      sessionStorage.setItem('altshelf-submit-form', stored)
      const view = render(<SubmitForm action={actionSpy} />)
      expect(screen.getByLabelText('Source URL')).toHaveValue('')
      expect(screen.getByLabelText('Notes')).toHaveValue('')
      view.unmount()
    }
  })

  it('leaves the form as it is where storage is refused', async () => {
    const refuse = () => {
      throw new DOMException('refused', 'SecurityError')
    }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse)
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(refuse)
    render(<SubmitForm action={actionSpy} />)
    await submitValid()

    expect(await screen.findByText('Thanks. A maintainer will review it.')).toBeInTheDocument()
  })
})

describe('the form opened again while a source is still on its way', () => {
  /** The next submission is answered when the test says so, and each test says so before it ends. */
  const holdAnswer = () => {
    let settle: (result: SubmitResult) => void = () => {}
    const answered = new Promise<SubmitResult>((resolve) => {
      settle = resolve
    })
    actionSpy.mockReturnValueOnce(answered)

    return (result: SubmitResult) =>
      act(async () => {
        settle(result)
        await answered
      })
  }

  const send = async (url: string) => {
    await user.type(screen.getByLabelText('Source URL'), url)
    await user.type(screen.getByLabelText('Notes'), 'Kept current.')
    await user.click(screen.getByRole('radio', { name: 'I found it' }))
    await user.click(screen.getByRole('button', { name: 'Submit' }))
  }

  const FIRST = 'https://example.com/first.json'
  const SECOND = 'https://example.com/second.json'

  it('has none of its words to send a second time, and has them again where it was not taken', async () => {
    const answer = holdAnswer()
    const sent = render(<SubmitForm action={actionSpy} />)
    await user.type(screen.getByLabelText('GitHub username'), 'octocat')
    await send(FIRST)
    sent.unmount()

    const meanwhile = render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Source URL')).toHaveValue('')
    expect(screen.getByLabelText('Notes')).toHaveValue('')
    expect(screen.getByRole('radio', { name: 'I found it' })).not.toBeChecked()
    expect(screen.getByLabelText('GitHub username')).toHaveValue('octocat')
    meanwhile.unmount()

    await answer({ ok: false, reason: 'unreachable' })
    render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Source URL')).toHaveValue(FIRST)
    expect(screen.getByLabelText('Notes')).toHaveValue('Kept current.')
  })

  it('has them again where the sending itself failed', async () => {
    let fail: (error: Error) => void = () => {}
    const dropped = new Promise<SubmitResult>((_resolve, reject) => {
      fail = reject
    })
    actionSpy.mockReturnValueOnce(dropped)
    const sent = render(<SubmitForm action={actionSpy} />)
    await send(FIRST)
    sent.unmount()
    await act(async () => {
      fail(new Error('the network dropped'))
      await expect(dropped).rejects.toThrow('the network dropped')
    })

    render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Source URL')).toHaveValue(FIRST)
  })

  it('has nothing of it once it was taken, though the form had closed by then', async () => {
    const answer = holdAnswer()
    const sent = render(<SubmitForm action={actionSpy} />)
    await send(FIRST)
    sent.unmount()
    await answer({ ok: true, url: 'https://github.com/STiXzoOR/altshelf/pull/1' })

    render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Source URL')).toHaveValue('')
    expect(screen.getByLabelText('Notes')).toHaveValue('')
  })

  it.each<[string, SubmitResult]>([
    ['taken', { ok: true, url: 'https://github.com/STiXzoOR/altshelf/pull/1' }],
    ['listed already', { ok: false, reason: 'duplicate', slug: 'delta' }],
    ['waiting for review already', { ok: false, reason: 'pending' }]
  ])('keeps the other source typed since, when the first is answered: %s', async (_said, result) => {
    const answer = holdAnswer()
    const sent = render(<SubmitForm action={actionSpy} />)
    await send(FIRST)
    sent.unmount()

    const meanwhile = render(<SubmitForm action={actionSpy} />)
    await user.type(screen.getByLabelText('Source URL'), SECOND)
    await answer(result)
    meanwhile.unmount()

    render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Source URL')).toHaveValue(SECOND)
  })

  it('holds back the second of two on their way, when the first has been answered', async () => {
    const answerFirst = holdAnswer()
    const answerSecond = holdAnswer()
    const one = render(<SubmitForm action={actionSpy} />)
    await send(FIRST)
    one.unmount()
    const two = render(<SubmitForm action={actionSpy} />)
    await send(SECOND)
    two.unmount()
    await answerFirst({ ok: false, reason: 'unreachable' })

    const three = render(<SubmitForm action={actionSpy} />)
    expect(screen.getByLabelText('Source URL')).toHaveValue('')
    three.unmount()
    await answerSecond({ ok: false, reason: 'unreachable' })
  })
})
