/**
 * Totals the milestone plans' checkboxes into `docs/plans/PROGRESS.md`.
 *
 * Each plan in `docs/plans/` is a sequence of phases, each phase a sequence of tasks, each task a list of `- [ ]`
 * steps. That is a perfectly good record of what is left and a useless one to read across five documents, so this
 * counts them and writes one table. `apps/web/__tests__/conventions/plan-progress.test.ts` asserts the committed
 * file equals what this produces, which is the same drift guard `design:sync` and the image-host allowlist have —
 * a tracker that can disagree with the plans is worse than no tracker.
 *
 * It reads nothing but the plans. A task's state comes from its own steps, or from a tick in its heading when the
 * work turned out to be already done and the steps were never followed; a struck-through heading is a task the
 * milestone dropped, and it counts as settled rather than outstanding.
 *
 * Run with `pnpm plan:status`.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '../../..')
const plansDir = join(root, 'docs/plans')
const specPath = join(root, 'docs/specs/2026-09-02-altshelf-design.md')
const outPath = join(plansDir, 'PROGRESS.md')

/** The generated file's own name, so reading the directory does not read the output. */
const OUTPUT_NAME = 'PROGRESS.md'

export type TaskStatus = 'done' | 'doing' | 'todo' | 'dropped'

export interface PlanTask {
  /** The number in the heading, as written: tasks are cited by it across the plans. */
  id: string
  title: string
  status: TaskStatus
  steps: number
  ticked: number
}

export interface PlanPhase {
  /** `A`, `B`, … or `—` for the tasks a plan wrote before naming a phase. */
  key: string
  title: string
  tasks: PlanTask[]
}

export type DeclaredStatus = 'complete' | 'in progress' | 'not started'

export interface Plan {
  file: string
  /**
   * What the plan says about itself, from its `**Status:**` line.
   *
   * A milestone that shipped has unticked boxes: nobody goes back to tick a recipe they have already followed, and
   * milestone 4 deliberately left steps unticked on tasks whose work turned out to be unnecessary. The declaration
   * is the record and the boxes are the recipe, so a plan declaring itself complete settles all of its tasks.
   */
  declared?: DeclaredStatus
  /** The milestone number alone, so two documents for milestone 1 both answer "is 1 planned". */
  milestone: string
  /** `1a`, `1b`, `2`, … — what the document is called in conversation. */
  slug: string
  title: string
  phases: PlanPhase[]
}

export interface SpecMilestone {
  number: string
  name: string
}

/**
 * A fence opens with three or more backticks or tildes and closes only with at least as many of the same
 * character. M1a nests ``` inside ````, and a parser that toggled on any fence would lose two thousand lines of
 * that document to a code block that had already closed.
 */
const FENCE = /^\s{0,3}(`{3,}|~{3,})/
const PHASE_HEADING = /^# (?:Phase|Part) ([A-Z]) [—-] (.+)$/
/** `### Task 30: …`, `### Task B1: …` and milestone 1b's bare `### A1: …` are all task headings. */
const TASK_HEADING = /^### (~~)?(?:Task )?([A-Za-z]?\d+[a-z]?): (.+?)(~~)?$/
const STEP = /^\s*- \[( |x)\]/
const PLAN_FILE = /^\d{4}-\d{2}-\d{2}-altshelf-m(\d+)([a-z]?)-/
const STATUS_LINE = /^\*\*Status:\*\*\s*(complete|in progress|not started)\b/

const UNPHASED = '—'

/** A task recorded as satisfied without its steps being followed. Milestone 4 has several. */
const TICKED_HEADING = '✅'

function statusOf(
  heading: string,
  steps: number,
  ticked: number,
  struck: boolean,
  declared: DeclaredStatus | undefined
): TaskStatus {
  if (struck) {
    return 'dropped'
  }
  if (declared === 'complete' || heading.includes(TICKED_HEADING) || (steps > 0 && ticked === steps)) {
    return 'done'
  }
  return ticked > 0 ? 'doing' : 'todo'
}

/**
 * Reads one plan document.
 *
 * Fenced blocks are skipped entirely: every plan holds bash and TypeScript whose lines begin with `#` and `-`, and
 * a parser that read those would report phases and steps that do not exist.
 */
export function parsePlan(source: string, file: string): Plan {
  const match = PLAN_FILE.exec(file)
  const phases: PlanPhase[] = []
  let phase: PlanPhase | undefined
  let task: { heading: string; id: string; title: string; struck: boolean; steps: number; ticked: number } | undefined
  let title = file
  let declared: DeclaredStatus | undefined
  let fence: string | undefined

  const closeTask = (): void => {
    if (task === undefined || phase === undefined) {
      return
    }
    phase.tasks.push({
      id: task.id,
      title: task.title,
      status: statusOf(task.heading, task.steps, task.ticked, task.struck, declared),
      steps: task.steps,
      ticked: task.ticked
    })
    task = undefined
  }

  const openPhase = (key: string, phaseTitle: string): void => {
    closeTask()
    phase = { key, title: phaseTitle, tasks: [] }
    phases.push(phase)
  }

  for (const line of source.split('\n')) {
    const marker = FENCE.exec(line)?.[1]
    if (marker !== undefined) {
      if (fence === undefined) {
        fence = marker
      } else if (marker[0] === fence[0] && marker.length >= fence.length) {
        fence = undefined
      }
      continue
    }
    if (fence !== undefined) {
      continue
    }

    const status = STATUS_LINE.exec(line)
    if (status !== null) {
      declared = status[1] as DeclaredStatus
    }

    if (line.startsWith('# ') && title === file) {
      title = line.slice(2).trim()
    }

    const phaseHeading = PHASE_HEADING.exec(line)
    if (phaseHeading !== null) {
      openPhase(phaseHeading[1] ?? UNPHASED, (phaseHeading[2] ?? '').trim())
      continue
    }

    const taskHeading = TASK_HEADING.exec(line)
    if (taskHeading !== null) {
      closeTask()
      if (phase === undefined) {
        openPhase(UNPHASED, 'Before the phases were named')
      }
      task = {
        heading: line,
        id: taskHeading[2] ?? '',
        title: (taskHeading[3] ?? '').trim(),
        struck: taskHeading[1] === '~~',
        steps: 0,
        ticked: 0
      }
      continue
    }

    const step = STEP.exec(line)
    if (step !== null && task !== undefined) {
      task.steps += 1
      if (step[1] === 'x') {
        task.ticked += 1
      }
    }
  }
  closeTask()

  const plan: Plan = {
    file,
    milestone: match?.[1] ?? '?',
    slug: `${match?.[1] ?? '?'}${match?.[2] ?? ''}`,
    title,
    phases
  }
  // A second pass is not needed: `declared` is read from the header, above every task heading in every plan.
  return declared === undefined ? plan : { ...plan, declared }
}

/** Every plan document, oldest milestone first. */
export function readPlans(): Plan[] {
  return readdirSync(plansDir)
    .filter((file) => file.endsWith('.md') && file !== OUTPUT_NAME)
    .toSorted()
    .map((file) => parsePlan(readFileSync(join(plansDir, file), 'utf8'), file))
    .toSorted((a, b) => Number(a.milestone) - Number(b.milestone) || a.slug.localeCompare(b.slug))
}

/**
 * The milestone table in spec §16.
 *
 * Parsed rather than copied, so a milestone added to the spec fails the coverage test rather than quietly having
 * no plan. §16's own words: "Nothing listed anywhere in this spec is outside these eight."
 */
export function milestonesFromSpec(): SpecMilestone[] {
  const spec = readFileSync(specPath, 'utf8')
  const section = spec.slice(spec.indexOf('## 16. Milestones'))
  const table = section.slice(0, section.indexOf('\n## ', 1))

  return table
    .split('\n')
    .map((line) => line.split('|').map((cell) => cell.trim()))
    .filter((cells) => cells.length > 3 && /^\d+$/.test(cells[1] ?? ''))
    .map((cells) => ({ number: cells[1] ?? '', name: cells[2] ?? '' }))
}

const settled = (task: PlanTask): boolean => task.status === 'done' || task.status === 'dropped'

function badge(tasks: readonly PlanTask[]): string {
  if (tasks.length === 0) {
    return '⬜'
  }
  if (tasks.every((task) => settled(task))) {
    return '✅'
  }
  return tasks.some((task) => task.status !== 'todo') ? '🔨' : '⬜'
}

const countSettled = (tasks: readonly PlanTask[]): number => tasks.filter((task) => settled(task)).length

/** `docs/plans/PROGRESS.md`, in full. Running this twice changes nothing. */
export function progressFrom(plans: readonly Plan[]): string {
  const specMilestones = new Map(milestonesFromSpec().map((milestone) => [milestone.number, milestone.name]))
  const lines: string[] = [
    '<!-- Generated by `pnpm plan:status`. Never hand-edit: tick the checkboxes in the plan documents. -->',
    '',
    '# Progress',
    '',
    'Every milestone in spec §16, every phase in its plan, and how many of that phase’s tasks are settled. A task is',
    'settled when all of its steps are ticked, when its heading carries a tick because the work turned out to be',
    'already done, or when the milestone dropped it and struck it through.',
    '',
    'Generated from the plans by `pnpm plan:status`. A conventions test fails when this file and the plans disagree,',
    'so the way to move a row is to tick a box in the plan it came from.',
    '',
    '## Milestones',
    '',
    '| #   | Milestone | Plan | Phases | Tasks | Settled | Status |',
    '| --- | --------- | ---- | ------ | ----- | ------- | ------ |'
  ]

  for (const plan of plans) {
    const tasks = plan.phases.flatMap((phase) => phase.tasks)
    const name = specMilestones.get(plan.milestone) ?? plan.title
    const declared = plan.declared ?? 'undeclared'
    lines.push(
      `| ${plan.slug} | ${name} | [${plan.file}](${plan.file}) | ${plan.phases.length} | ${tasks.length} | ${countSettled(tasks)} | ${badge(tasks)} ${declared} |`
    )
  }

  const unplanned = [...specMilestones].filter(([number]) => !plans.some((plan) => plan.milestone === number))
  for (const [number, name] of unplanned) {
    lines.push(`| ${number} | ${name} | — | 0 | 0 | 0 | ⬜ unplanned |`)
  }

  lines.push('', '## Phases', '', '| Milestone | Phase | Tasks | Settled | Status |', '| --- | --- | --- | --- | --- |')

  for (const plan of plans) {
    for (const phase of plan.phases) {
      const label = phase.key === UNPHASED ? phase.title : `${phase.key} — ${phase.title}`
      lines.push(
        `| ${plan.slug} | ${label} | ${phase.tasks.length} | ${countSettled(phase.tasks)} | ${badge(phase.tasks)} |`
      )
    }
  }

  const all = plans.flatMap((plan) => plan.phases.flatMap((phase) => phase.tasks))
  lines.push(
    '',
    '## Outstanding',
    '',
    'Every task not yet settled, in the order it is meant to be done.',
    '',
    '| Milestone | Phase | Task | Steps ticked |',
    '| --- | --- | --- | --- |'
  )

  for (const plan of plans) {
    for (const phase of plan.phases) {
      for (const task of phase.tasks.filter((entry) => !settled(entry))) {
        lines.push(`| ${plan.slug} | ${phase.key} | ${task.id}. ${task.title} | ${task.ticked}/${task.steps} |`)
      }
    }
  }

  lines.push('', `**${countSettled(all)} of ${all.length} tasks settled** across ${plans.length} plan documents.`, '')

  return lines.join('\n')
}

if (process.argv[1] === import.meta.filename) {
  const plans = readPlans()
  writeFileSync(outPath, progressFrom(plans))
  console.log(`wrote ${outPath}`)
}
