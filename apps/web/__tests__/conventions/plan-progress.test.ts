import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { milestonesFromSpec, parsePlan, progressFrom, readPlans } from '../../scripts/plan-status.ts'

/**
 * The milestone plans are the project's only record of what is left, and a checkbox nobody totals is a plan nobody
 * reads. `docs/plans/PROGRESS.md` is generated from those checkboxes, so this is the drift test that keeps the
 * tracker and the plans from disagreeing — the same shape `image-hosts.test.ts` and the design-document tests use.
 *
 * ADR 0025: nothing is deferred silently. A milestone in spec §16 with no plan document is exactly that, so the
 * coverage assertion is here too.
 */
const root = join(import.meta.dirname, '../../../../')

describe('the plan progress tracker', () => {
  it('is exactly what the generator produces', () => {
    expect(readFileSync(join(root, 'docs/plans/PROGRESS.md'), 'utf8')).toBe(progressFrom(readPlans()))
  })

  it('has a plan document for every milestone spec §16 names', () => {
    const planned = new Set(readPlans().map((plan) => plan.milestone))
    const uncovered = milestonesFromSpec()
      .filter((milestone) => !planned.has(milestone.number))
      .map((milestone) => `${milestone.number} ${milestone.name}`)

    expect(uncovered).toEqual([])
  })

  it('reads the milestone table it checks against', () => {
    expect(milestonesFromSpec().length).toBe(8)
  })

  it('reads a status declaration from every plan', () => {
    // A plan whose milestone shipped has unticked boxes, because nobody goes back to tick a recipe they already
    // followed. The declaration is the record; the boxes are the recipe.
    for (const plan of readPlans()) {
      expect({ file: plan.file, status: plan.declared }).toMatchObject({
        file: plan.file,
        status: expect.stringMatching(/^(complete|in progress|not started)$/)
      })
    }
  })

  it('finds tasks in every plan it reads', () => {
    for (const plan of readPlans()) {
      expect({ file: plan.file, tasks: plan.phases.flatMap((phase) => phase.tasks).length }).toMatchObject({
        file: plan.file,
        tasks: expect.any(Number)
      })
      expect(plan.phases.flatMap((phase) => phase.tasks).length).toBeGreaterThan(0)
    }
  })
})

describe('parsePlan', () => {
  const source = [
    '# AltShelf Milestone 9 — the example',
    '',
    '# Phase A — the first phase',
    '',
    '### Task 1: a finished task',
    '- [x] **Step 1: do it**',
    '- [x] **Step 2: commit**',
    '',
    '### Task 2: a started task',
    '- [x] **Step 1: do it**',
    '- [ ] **Step 2: commit**',
    '',
    '### ~~Task 3: a dropped task~~',
    'Dropped, with a reason.',
    '',
    '# Phase B — the second phase',
    '',
    '### Task 4: an untouched task',
    '- [ ] **Step 1: do it**',
    '',
    '### Task 5: a task recorded as satisfied ✅',
    '- [ ] **Step 1: never ticked, because nothing was needed**',
    '',
    '```bash',
    '# Phase C — not a phase, it is a shell comment',
    '### Task 6: not a task either',
    '- [ ] not a step',
    '```',
    ''
  ].join('\n')

  const plan = parsePlan(source, '2026-09-04-altshelf-m9-example.md')

  it('takes the milestone number from the filename', () => {
    expect(plan.milestone).toBe('9')
  })

  it('finds both phases and puts each task in its own', () => {
    expect(plan.phases.map((phase) => phase.key)).toEqual(['A', 'B'])
    expect(plan.phases.map((phase) => phase.tasks.length)).toEqual([3, 2])
  })

  it('reads nothing inside a fenced code block', () => {
    // Every plan has bash and TypeScript blocks whose lines begin with # and -, and a parser that counted them
    // would report phases and steps that do not exist.
    expect(plan.phases.map((phase) => phase.key)).not.toContain('C')
    expect(plan.phases.flatMap((phase) => phase.tasks).map((task) => task.title)).not.toContain('not a task either')
  })

  it('calls a task done when every step is ticked', () => {
    expect(plan.phases[0]?.tasks[0]).toMatchObject({ status: 'done', steps: 2, ticked: 2 })
  })

  it('calls a task doing when some are', () => {
    expect(plan.phases[0]?.tasks[1]).toMatchObject({ status: 'doing', steps: 2, ticked: 1 })
  })

  it('calls a struck-through task dropped rather than outstanding', () => {
    expect(plan.phases[0]?.tasks[2]).toMatchObject({ status: 'dropped' })
  })

  it('calls an untouched task todo', () => {
    expect(plan.phases[1]?.tasks[0]).toMatchObject({ status: 'todo', ticked: 0 })
  })

  it('honours a tick in the heading over unticked steps', () => {
    // Milestone 4 records several tasks as satisfied without ticking their steps, because the work turned out to
    // be already done. The heading is the record; the steps are the recipe nobody had to follow.
    expect(plan.phases[1]?.tasks[1]).toMatchObject({ status: 'done' })
  })
})

describe('parsePlan on the shapes the older plans use', () => {
  it('does not lose the rest of a document to a nested fence', () => {
    // M1a nests ``` inside ````, so a parser that toggles on any fence swallows two thousand lines.
    const source = [
      '# AltShelf Milestone 9 — the example',
      '**Status:** complete',
      '',
      '### Task 1: writes a file containing a code fence',
      '',
      '````md',
      '```ts',
      'const x = 1',
      '```',
      '````',
      '',
      '- [x] **Step 1: do it**',
      '',
      '### Task 2: still found',
      '- [ ] **Step 1: do it**',
      ''
    ].join('\n')

    const plan = parsePlan(source, '2026-09-04-altshelf-m9-example.md')
    expect(plan.phases.flatMap((phase) => phase.tasks).map((task) => task.id)).toEqual(['1', '2'])
  })

  it('reads the lettered task headings milestone 1b uses', () => {
    const source = [
      '# AltShelf Milestone 9 — the example',
      '**Status:** complete',
      '',
      '# Phase A — infrastructure',
      '### A1: the repository',
      '- [ ] **Step 1: do it**',
      '',
      '# Phase B — repository content',
      '### Task B1: release shape',
      '- [ ] **Step 1: do it**',
      ''
    ].join('\n')

    const plan = parsePlan(source, '2026-09-03-altshelf-m9-example.md')
    expect(plan.phases.flatMap((phase) => phase.tasks).map((task) => task.id)).toEqual(['A1', 'B1'])
  })

  it('settles every task in a plan that declares itself complete', () => {
    const source = [
      '# AltShelf Milestone 9 — the example',
      '**Status:** complete — merged in #5.',
      '',
      '### Task 1: never ticked, because it shipped before this tracker existed',
      '- [ ] **Step 1: do it**',
      ''
    ].join('\n')

    const plan = parsePlan(source, '2026-09-03-altshelf-m9-example.md')
    expect(plan.declared).toBe('complete')
    expect(plan.phases[0]?.tasks[0]?.status).toBe('done')
  })

  it('leaves an in-progress plan to its own checkboxes', () => {
    const source = [
      '# AltShelf Milestone 9 — the example',
      '**Status:** in progress',
      '',
      '### Task 1: half done',
      '- [x] **Step 1: do it**',
      '- [ ] **Step 2: commit**',
      ''
    ].join('\n')

    expect(parsePlan(source, '2026-09-04-altshelf-m9-example.md').phases[0]?.tasks[0]?.status).toBe('doing')
  })
})
