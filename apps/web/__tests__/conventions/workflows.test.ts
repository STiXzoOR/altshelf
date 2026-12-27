import { spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, delimiter, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

/**
 * The workflow table in spec §3.6 is what `.github/workflows` holds.
 *
 * The repository already tests its own shape in this folder; workflows are part of that shape, and a broken cron
 * expression or a workflow with `write-all` is invisible until the day it runs. The four STiX and mirror workflows
 * belong to milestone 7 and are listed as pending so that this test fails the day they land without the list
 * shrinking — ADR 0025, nothing is deferred silently.
 */
const root = join(import.meta.dirname, '../../../..')
const workflowsDir = join(root, '.github/workflows')

/** Named in §3.6, owed by a milestone that has not written it yet. Remove each one the day its file lands. */
const PENDING = ['stix-sync.yml', 'stix-links.yml', 'stix-release.yml', 'mirror-feeds.yml']

interface VercelConfig {
  installCommand: string
  buildCommand: string
  git?: unknown
}

interface Step {
  name?: string
  id?: string
  if?: string
  run?: string
  uses?: string
  with?: Record<string, unknown>
  env?: Record<string, string>
}

interface Job {
  env?: Record<string, string>
  steps: Step[]
}

/** A job that calls another workflow in place of having steps. */
interface CallingJob {
  uses: string
  needs?: string
  if?: string
  permissions?: Record<string, string>
  secrets?: Record<string, string>
}

interface Workflow {
  name: string
  on: Record<string, unknown> | string
  permissions?: unknown
  concurrency?: unknown
  jobs: Record<string, Job | CallingJob>
}

function specWorkflowNames(): string[] {
  const spec = readFileSync(join(root, 'docs/specs/2026-09-02-altshelf-design.md'), 'utf8')
  const section = spec.slice(spec.indexOf('### 3.6 CI workflows'), spec.indexOf('## 4. Feed format package'))
  return [...section.matchAll(/^\| `([a-z0-9-]+\.yml)`/gm)].map((match) => match[1] ?? '')
}

const workflowFiles = (): string[] => readdirSync(workflowsDir).filter((file) => file.endsWith('.yml'))

const workflow = (file: string): Workflow => parse(readFileSync(join(workflowsDir, file), 'utf8')) as Workflow

/** One job that has steps of its own, which is every job but a call to another workflow. */
function jobOf(file: string, name: string): Job {
  const job = workflow(file).jobs[name]
  if (job === undefined || !('steps' in job)) {
    throw new Error(`${file} has no job "${name}" with steps`)
  }
  return job
}

const isScheduled = (entry: Workflow): boolean => typeof entry.on === 'object' && 'schedule' in entry.on

describe('the workflow table in §3.6 is what .github/workflows holds', () => {
  it('reads the table it checks against', () => {
    expect(specWorkflowNames().length).toBeGreaterThan(5)
  })

  it('has a file for every workflow the spec names, less the ones a milestone still owes', () => {
    const present = workflowFiles()
    const missing = specWorkflowNames().filter((name) => !present.includes(name))
    expect(missing.toSorted()).toEqual(PENDING.toSorted())
  })

  it('has no workflow the spec does not name', () => {
    const named = specWorkflowNames()
    expect(workflowFiles().filter((file) => !named.includes(file))).toEqual([])
  })

  it('gives every scheduled workflow a valid cron and a manual trigger', () => {
    const scheduled = workflowFiles().map(workflow).filter(isScheduled)
    expect(scheduled.map((entry) => entry.name).toSorted()).toEqual(['Discover', 'Index'])
    for (const entry of scheduled) {
      const on = entry.on as { schedule: { cron: string }[]; workflow_dispatch?: unknown }
      expect(on.schedule[0]?.cron, entry.name).toMatch(/^(\S+\s+){4}\S+$/)
      expect(on, entry.name).toHaveProperty('workflow_dispatch')
    }
  })

  // Every scheduled index run ends in a deployment (ADR 0044), so this cron is also the deployment budget. It
  // asked for four builds a day to serve feeds that move far more slowly than that.
  it('asks for at most one deployment a day', () => {
    const on = workflow('index.yml').on as { schedule: { cron: string }[] }
    const [minute, hour, dayOfMonth, month, dayOfWeek] = (on.schedule[0]?.cron ?? '').split(/\s+/)
    // A fixed minute at a fixed hour, every day: one tick, and so one deployment.
    expect([minute, hour].every((field) => /^\d+$/.test(field ?? ''))).toBe(true)
    expect([dayOfMonth, month, dayOfWeek]).toEqual(['*', '*', '*'])
  })

  it('grants no workflow more permission than it uses', () => {
    // The App has contents:write and pull_requests:write on one repository and nothing else (§12). A workflow
    // with a broader default token is the same exposure by another route.
    for (const file of workflowFiles()) {
      const entry = workflow(file)
      expect(entry.permissions, file).toBeDefined()
      expect(entry.permissions, file).not.toBe('write-all')
    }
  })

  it('never hands a scheduled workflow the repository token as its identity', () => {
    // Both authenticate as the App from secrets, so what they open triggers the checks a bot token would not.
    for (const file of ['discover.yml', 'health.yml']) {
      const text = readFileSync(join(workflowsDir, file), 'utf8')
      expect(text, file).toContain('GITHUB_APP_PRIVATE_KEY')
      expect(text, file).not.toContain('GITHUB_TOKEN')
    }
  })
})

/** The repository is public: anybody can open a pull request, from a copy of it that names its files as they like. */
describe('a pull request from a stranger', () => {
  const asked = workflowFiles().filter((file) => {
    const on = workflow(file).on
    return typeof on === 'object' && 'pull_request' in on
  })
  const steps = asked.flatMap((file) =>
    Object.values(workflow(file).jobs).flatMap((job) => ('steps' in job ? job.steps : []))
  )

  it('is looked at by these workflows, with no access to the secrets', () => {
    expect(asked.toSorted()).toEqual(['ci.yml', 'e2e.yml', 'registry.yml'])
    for (const file of workflowFiles()) {
      expect(readFileSync(join(workflowsDir, file), 'utf8'), file).not.toContain('pull_request_target')
    }
  })

  it('writes nothing of its own into a script: what it names arrives as a variable', () => {
    const pasted = steps.flatMap((step) =>
      [...(step.run ?? '').matchAll(/\$\{\{\s*(.*?)\s*\}\}/g)].map((match) => match[1])
    )

    expect([...new Set(pasted)]).toEqual(['github.base_ref'])
  })

  it('gets no comment, which its token could not write, and does not fail for it', () => {
    const comments = steps.filter((step) => step.uses?.startsWith('actions/github-script@'))

    expect(comments).toHaveLength(2)
    for (const step of comments) {
      expect(step.if, step.name).toContain('github.event.pull_request.head.repo.full_name == github.repository')
    }
  })

  it("reads the registry's findings in the run's summary", () => {
    const lint = jobOf('registry.yml', 'lint').steps.find((step) => step.id === 'lint')

    expect(lint?.run).toContain('GITHUB_STEP_SUMMARY')
  })
})

describe('the release pull request', () => {
  const steps = (): Step[] => jobOf('release.yml', 'changesets').steps
  const find = (action: string): Step | undefined => steps().find((step) => step.uses?.startsWith(`${action}@`))

  it('is opened and pushed by the App, so its checks run', () => {
    // GitHub holds the checks of a pull request its own token opened until somebody approves them, so every release
    // sat on two checks that had never started. The branch is pushed with whatever token the checkout kept.
    const token = '${{ steps.app.outputs.token }}'
    expect(find('actions/create-github-app-token')).toMatchObject({ id: 'app' })
    expect(find('actions/checkout')?.with?.['token']).toBe(token)
    expect(find('changesets/action')?.env?.['GITHUB_TOKEN']).toBe(token)
  })

  it('asks for a token that can write the branch and the pull request, and nothing else', () => {
    const asked = Object.entries(find('actions/create-github-app-token')?.with ?? {})
    expect(Object.fromEntries(asked.filter(([name]) => name.startsWith('permission-')))).toEqual({
      'permission-contents': 'write',
      'permission-pull-requests': 'write'
    })
    // The job's own token then has nothing left to write.
    expect(workflow('release.yml').permissions).toEqual({ contents: 'read', 'id-token': 'write' })
  })
})

describe('the snapshot (ADR 0044)', () => {
  // The asset every reader downloads, read from the script the deployment runs rather than written a second time.
  const asset = /const ASSET = '([^']+)'/.exec(
    readFileSync(join(root, 'packages/indexer/scripts/pull.ts'), 'utf8')
  )?.[1]

  /** What a step sees: the job's environment with its own laid over it. */
  const scope = (job: Job, step: Step): Record<string, string> => ({ ...job.env, ...step.env })

  const jobs = (): [string, Job][] =>
    workflowFiles().flatMap((file) =>
      Object.entries(workflow(file).jobs).flatMap(([name, job]): [string, Job][] =>
        'steps' in job ? [[`${file} ${name}`, job]] : []
      )
    )

  it('reads the asset name it checks against', () => {
    expect(asset).toBe('catalogue.db')
  })

  it('publishes the snapshot under the name every reader downloads', () => {
    // `gh release upload` reads text after a `#` as a display label, not as the asset's name. From 2026-09-08 to
    // 2026-10-17 every index run uploaded `published.db` labelled "catalogue.db", and the `catalogue.db` the indexer,
    // the build and the health job all download was never replaced: the site served one day's catalogue for six
    // weeks, and no failure count ever grew past the one that file recorded.
    const index = jobOf('index.yml', 'index')
    const upload = index.steps.find((step) => step.run?.includes('gh release upload snapshot'))
    const uploads = [...(upload?.run ?? '').matchAll(/gh release upload snapshot\s+"?([^"\s]+)"?/g)]
    const files = uploads.map((match) => match[1] ?? '')
    expect(files.join(' ')).not.toContain('#')

    const pathOf = (file: string): string =>
      file.replace(/^\$(\w+)$/, (_, name: string) => scope(index, upload as Step)[name] ?? '')
    // The one it replaces goes up first, so the release never has neither.
    expect(files.map((file) => basename(pathOf(file)))).toEqual(['catalogue-previous.db', asset])
  })

  it('checks that the release now carries the file the run wrote', () => {
    // The upload above can go wrong without failing, which is how six weeks passed with every run green. The
    // release records each asset's digest, so the run compares it with the file it just published.
    const steps = jobOf('index.yml', 'index').steps
    const upload = steps.findIndex((step) => step.run?.includes('gh release upload snapshot'))
    const check = steps.findIndex((step) => /\.digest/.test(step.run ?? '') && /sha256sum/.test(step.run ?? ''))
    expect(check).toBeGreaterThan(upload)
  })

  /**
   * The two steps that touch the release, run as they are written against a `gh` that keeps its releases in a folder.
   *
   * What the published file holds of a source that is offline exists nowhere else, so what these steps do when something
   * fails matters more than what they say. An empty asset stands for one whose upload broke: GitHub keeps its name, in
   * the state `starter`.
   */
  describe('and the release, when something fails', () => {
    const GH = `#!/bin/bash
[ "$1" = release ] || exit 64
echo "$*" >> "$STORE.log"
if [ "$2" = "$FAILS" ] || [ "$2 $4" = "$FAILS" ]; then echo 'HTTP 502' >&2; exit 1; fi
case "$2" in
  list) ls "$STORE" ;;
  view)
    [ -d "$STORE/$3" ] || { echo 'release not found' >&2; exit 1; }
    for file in "$STORE/$3"/*; do
      [ -e "$file" ] || continue
      state=uploaded; [ -s "$file" ] || state=starter
      echo "{\\"name\\":\\"$(basename "$file")\\",\\"state\\":\\"$state\\"}"
    done | jq -s '{assets: .}' | jq -r "\${7:-.}" ;;
  create) mkdir "$STORE/$3" ;;
  download) cp "$STORE/$3/$5" "$7" ;;
  upload)
    mv "$STORE/$3/$(basename "$4")" "$STORE.trash" 2>/dev/null
    ls "$STORE/$3" | tr '\\n' ' ' >> "$STORE.held"; echo >> "$STORE.held"
    [ "$(basename "$4")" = "$FAILS" ] && { echo 'HTTP 502' >&2; exit 1; }
    cp "$4" "$STORE/$3/" ;;
esac
`

    /** A release with these assets, or none at all, and a folder for the job's own files. */
    function given(assets: Record<string, string> | null) {
      const folder = mkdtempSync(join(tmpdir(), 'altshelf-index-'))
      const store = join(folder, 'releases')
      mkdirSync(join(folder, 'bin'))
      mkdirSync(join(store, 'v1'), { recursive: true })
      writeFileSync(join(folder, 'bin/gh'), GH)
      chmodSync(join(folder, 'bin/gh'), 0o755)
      if (assets !== null) {
        mkdirSync(join(store, 'snapshot'))
        for (const [name, text] of Object.entries(assets)) {
          writeFileSync(join(store, 'snapshot', name), text)
        }
      }

      const read = (path: string): string | null => (existsSync(path) ? readFileSync(path, 'utf8') : null)
      const run = (name: string, fails = ''): number | null => {
        const job = jobOf('index.yml', 'index')
        const step = job.steps.find((candidate) => candidate.name === name)
        const env = Object.fromEntries(
          Object.entries(scope(job, step ?? {})).map(([key, value]) => [
            key,
            value.replace('${{ github.workspace }}', folder)
          ])
        )
        return spawnSync('bash', ['-e', '-c', step?.run ?? 'exit 65'], {
          cwd: folder,
          env: {
            ...process.env,
            ...env,
            STORE: store,
            FAILS: fails,
            PATH: `${join(folder, 'bin')}${delimiter}${process.env['PATH'] ?? ''}`
          }
        }).status
      }

      return {
        download: (fails?: string) => run('Download the published snapshot', fails),
        publish: (fails?: string) => {
          writeFileSync(join(folder, 'catalogue.db'), 'new')
          return run('Publish the snapshot', fails)
        },
        /** What the run starts from: `null` is an empty catalogue. */
        working: () => read(join(folder, 'working.db')),
        asset: (name: string) => read(join(store, 'snapshot', name)),
        /** What the release still held at the worst moment of each upload. */
        held: () => (read(`${store}.held`) ?? '').trimEnd().split('\n')
      }
    }

    it('starts from the published catalogue', () => {
      const release = given({ 'catalogue.db': 'old' })
      expect(release.download()).toBe(0)
      expect(release.working()).toBe('old')
    })

    it.each([
      ['no release', null],
      ['a release with nothing in it', {}]
    ])('starts empty when there is %s', (_, assets) => {
      const release = given(assets)
      expect(release.download()).toBe(0)
      expect(release.working()).toBeNull()
      expect(release.publish()).toBe(0)
      expect(release.asset('catalogue.db')).toBe('new')
      expect(release.asset('catalogue-previous.db')).toBeNull()
    })

    it.each(['list', 'view', 'download'])('ends the run when GitHub does not answer: gh release %s', (call) => {
      const release = given({ 'catalogue.db': 'old' })
      expect(release.download(call)).not.toBe(0)
      expect(release.working()).toBeNull()
    })

    it('keeps the catalogue it replaces beside the new one, and always holds one of the two', () => {
      const release = given({ 'catalogue.db': 'old', 'catalogue-previous.db': 'older' })
      release.download()
      expect(release.publish()).toBe(0)
      expect(release.asset('catalogue.db')).toBe('new')
      expect(release.asset('catalogue-previous.db')).toBe('old')
      expect(release.held().map((assets) => assets.trim())).toEqual(['catalogue.db', 'catalogue-previous.db'])
    })

    it('starts from the previous one when an upload lost the other, and does not risk it again', () => {
      const release = given({ 'catalogue.db': 'old' })
      release.download()
      expect(release.publish('catalogue.db')).not.toBe(0)
      expect(release.asset('catalogue.db')).toBeNull()

      const next = given({ 'catalogue-previous.db': 'old' })
      expect(next.download()).toBe(0)
      expect(next.working()).toBe('old')
      expect(next.publish()).toBe(0)
      expect(next.asset('catalogue.db')).toBe('new')
      expect(next.held().every((assets) => assets.includes('catalogue-previous.db'))).toBe(true)
    })

    it('starts from the previous one when a broken upload left only the name of the other', () => {
      const release = given({ 'catalogue.db': '', 'catalogue-previous.db': 'old' })
      expect(release.download()).toBe(0)
      expect(release.working()).toBe('old')
      expect(release.publish()).toBe(0)
      expect(release.asset('catalogue.db')).toBe('new')
      expect(release.asset('catalogue-previous.db')).toBe('old')
    })
  })

  it('takes no asset for published before it is uploaded, wherever a workflow looks for one', () => {
    const looks = workflowFiles().flatMap((file) =>
      readFileSync(join(root, '.github/workflows', file), 'utf8')
        .split('\n')
        .filter((line) => line.includes('--json assets'))
    )
    expect(looks).toHaveLength(2)
    for (const look of looks) {
      expect(look).toContain('.state == "uploaded"')
    }
  })

  it('gives every job that reads the snapshot a file to read first', () => {
    // `health.yml` pointed ALTSHELF_SNAPSHOT at a file no step had written, from the day the database became a
    // snapshot until 2026-10-17, and failed every run on "unable to open database file".
    const writes = /snapshot:pull|gh release download snapshot|db:seed-e2e/
    const reads = /indexer:health|indexer:run|turbo run build|pnpm e2e/
    const readers = jobs().filter(([, job]) =>
      job.steps.some((step) => 'ALTSHELF_SNAPSHOT' in scope(job, step) && reads.test(step.run ?? ''))
    )
    expect(readers.map(([name]) => name).toSorted()).toEqual([
      'e2e.yml playwright',
      'health.yml health',
      'index.yml index'
    ])

    for (const [name, job] of readers) {
      const firstRead = job.steps.findIndex(
        (step) => 'ALTSHELF_SNAPSHOT' in scope(job, step) && reads.test(step.run ?? '')
      )
      const firstWrite = job.steps.findIndex((step) => writes.test(step.run ?? ''))
      expect(firstWrite, name).toBeGreaterThanOrEqual(0)
      expect(firstWrite, name).toBeLessThan(firstRead)
    }
  })

  it('lets the build see the file, which Turborepo hides unless it is told of it', () => {
    // From the first end-to-end run until 2026-12-27 the site under test was built with no catalogue, and said nothing.
    const turbo: { tasks: Record<string, { env?: string[] }> } = JSON.parse(
      readFileSync(join(root, 'turbo.json'), 'utf8').replaceAll(/^\s*\/\/.*$/gm, '')
    )
    expect(turbo.tasks['@altshelf/web#build']?.env).toContain('ALTSHELF_SNAPSHOT')
  })

  it('looks at the machine before a browser test does, in every browser', () => {
    // GitHub's Macs are set to less transparency, and a hundred tests of the glass took twenty minutes to say so.
    const job = jobs().find(([name]) => name === 'e2e.yml playwright')?.[1]
    const runs = job?.steps.map((step) => step.run ?? '') ?? []
    const look = runs.findIndex((run) => run.includes('check-machine.ts "$BROWSER"'))
    expect(look).toBeGreaterThan(0)
    expect(look).toBeLessThan(runs.findIndex((run) => run.startsWith('pnpm e2e --project="$BROWSER"')))
  })

  it('starts the health report once the run it judges has published, and never by the clock', () => {
    // By the clock it reported yesterday's snapshot whenever GitHub started the index run late.
    expect(Object.keys(workflow('health.yml').on as object).toSorted()).toEqual(['workflow_call', 'workflow_dispatch'])

    const call = workflow('index.yml').jobs['health'] as CallingJob
    expect(call).toMatchObject({ needs: 'index', uses: './.github/workflows/health.yml' })
    expect(call.if).toBeUndefined()
    expect(call.permissions).toEqual({ contents: 'read' })
    // A called workflow sees only the secrets it is given.
    const used = [...readFileSync(join(workflowsDir, 'health.yml'), 'utf8').matchAll(/secrets\.(\w+)/g)]
    const names = used.map((match) => match[1] ?? '')
    expect(call.secrets).toEqual(Object.fromEntries(names.map((name) => [name, `\${{ secrets.${name} }}`])))
    const declared = (workflow('health.yml').on as { workflow_call: { secrets: object } }).workflow_call.secrets
    expect(Object.keys(declared).toSorted()).toEqual(names.toSorted())
  })

  it('pulls the health job its snapshot with the read-only job token, not the App', () => {
    // GitHub answers a build that names itself more often than one that does not. The job's own token can only read
    // here, and it is what the index job downloads with. The App's key can open issues and pull requests, and a
    // step that only reads has no business holding it: the App is the identity for what the job writes.
    const health = jobOf('health.yml', 'health')
    const pull = health.steps.find((step) => step.run?.includes('snapshot:pull'))
    expect(pull).toBeDefined()
    const env = scope(health, pull ?? {})
    expect(env['GH_TOKEN']).toBe('${{ github.token }}')
    expect(env).not.toHaveProperty('GITHUB_APP_PRIVATE_KEY')
  })
})

describe('a production deployment is built here (ADR 0044)', () => {
  const deploy = (): Workflow => workflow('deploy.yml')
  const steps = (): Step[] => jobOf('deploy.yml', 'production').steps
  const at = (pattern: RegExp): number => steps().findIndex((step) => pattern.test(step.run ?? step.uses ?? ''))

  it('runs on a push to main, when the index run calls it, and by hand', () => {
    expect(deploy().on).toMatchObject({ push: { branches: ['main'] } })
    expect(Object.keys(deploy().on as object).toSorted()).toEqual(['push', 'workflow_call', 'workflow_dispatch'])
  })

  it('builds, signs in, deploys what it built, and waits until the site serves it, in that order', () => {
    const order = [
      at(/^pnpm dlx vercel@catalog: build --prod$/),
      at(/^vercel\/authenticate-cli-action@/),
      at(/^pnpm dlx vercel@catalog: deploy --prebuilt --prod$/),
      at(/indexer:await-served/)
    ]
    expect(order.every((index) => index >= 0)).toBe(true)
    expect(order).toEqual(order.toSorted((a, b) => a - b))
  })

  it('holds no credential: it trades its own identity for one that lasts minutes', () => {
    // Vercel trusts this workflow on `main` through an OIDC policy, so there is no token to store, leak or rotate.
    // The build needs none of the deployment's secrets either; they stay on Vercel.
    expect(deploy().permissions).toEqual({ contents: 'read', 'id-token': 'write' })
    expect(readFileSync(join(workflowsDir, 'deploy.yml'), 'utf8')).not.toContain('secrets.')
  })

  it('pins the action it signs in with to a commit, because that step holds the credential', () => {
    expect(steps()[at(/^vercel\/authenticate-cli-action@/)]?.uses).toMatch(/@[0-9a-f]{40}$/)
  })

  it('always builds the tip of main, so a slow index run cannot put an older commit back', () => {
    expect(steps()[at(/^actions\/checkout@/)]?.with).toMatchObject({ ref: 'main' })
  })

  it('never overlaps another deployment, and lets one that started finish', () => {
    expect(deploy().concurrency).toEqual({ group: 'deploy', 'cancel-in-progress': false })
  })

  it('gives the build an identity of its own, so a tab opened before it keeps working', () => {
    expect(steps()[at(/^pnpm dlx vercel@catalog: build --prod$/)]?.env?.['ALTSHELF_DEPLOYMENT_ID']).toBe(
      '${{ github.run_id }}-${{ github.run_attempt }}'
    )
  })

  it('follows every scheduled index run, once the snapshot is published', () => {
    const job = workflow('index.yml').jobs['deploy']
    expect(job).toMatchObject({
      needs: 'index',
      if: "${{ github.event_name == 'schedule' || inputs.deploy }}",
      uses: './.github/workflows/deploy.yml'
    })
  })

  it('follows an index run by hand only when that is asked for', () => {
    const on = workflow('index.yml').on as { workflow_dispatch: { inputs: Record<string, unknown> } }
    expect(on.workflow_dispatch.inputs['deploy']).toMatchObject({ type: 'boolean', default: false })
  })

  it('waits for the deployment it made, not for one that carries the same catalogue', () => {
    // On a push the old deployment already serves this catalogue, so its date alone says nothing about the new one.
    const identity = steps()[at(/^pnpm dlx vercel@catalog: build --prod$/)]?.env?.['ALTSHELF_DEPLOYMENT_ID']
    expect(steps()[at(/indexer:await-served/)]?.env?.['ALTSHELF_DEPLOYMENT_ID']).toBe(identity)
  })

  it('is the only way to production: nothing asks Vercel to build it', () => {
    for (const file of workflowFiles()) {
      expect(readFileSync(join(workflowsDir, file), 'utf8'), file).not.toContain('VERCEL_DEPLOY_HOOK')
    }
    const vercel = JSON.parse(readFileSync(join(root, 'apps/web/vercel.json'), 'utf8')) as VercelConfig
    expect(vercel.git).toEqual({ deploymentEnabled: { main: false } })
  })
})

describe('the deployment', () => {
  const vercel = JSON.parse(readFileSync(join(root, 'apps/web/vercel.json'), 'utf8')) as VercelConfig

  it('installs from the workspace root, so the virtual store stays out of the application', () => {
    // Vercel runs this in `apps/web`, and since 2026-12-14 its build image hands pnpm a virtual store path relative
    // to the working directory. Installed from there the store lands in `apps/web/node_modules/.pnpm`, where pnpm's
    // own link back to `@altshelf/web` points at an ancestor; Turbopack's file tracing walks into it and refuses to
    // build. From the root the same path is the store every other machine has.
    expect(vercel.installCommand).toBe('cd ../.. && pnpm install --frozen-lockfile')
  })

  it('downloads the catalogue rather than reaching for a database (ADR 0044)', () => {
    // The build carries the snapshot the indexer published; there is no database to migrate and none to read. A
    // build that cannot fetch it fails rather than shipping an empty site, and the previous deployment keeps
    // serving.
    expect(vercel.buildCommand).toMatch(/snapshot:pull/)
    expect(vercel.buildCommand).toMatch(/&& pnpm turbo run build/)
    expect(vercel.buildCommand).not.toMatch(/migrate/)
  })
})
