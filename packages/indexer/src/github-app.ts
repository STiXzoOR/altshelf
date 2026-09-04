/**
 * The one privileged thing in AltShelf: the client that writes to this repository as the installed GitHub App.
 *
 * Everything else in the project reads. This module holds the only credential that can change the registry, and it
 * can only spend it in the open — a branch and a pull request a maintainer merges — because a merged pull request is
 * the project's only gate. There is deliberately no method here that lands a commit on the default branch, no method
 * that merges, and no method that reads or writes anything outside the one installation.
 *
 * The commit is assembled through the git data API — a blob per file, one tree on the base tree, one commit, then the
 * ref — rather than through the contents API, which writes a separate commit per file. A submission of two files
 * should read as one change in the pull request, and a discovery run proposing forty sources should not be forty
 * commits with forty notification emails.
 *
 * `amend` exists for the two callers that run on a schedule and rewrite the same branch each time: the crawler and
 * the health issue. Without it a weekly run would either fail on the branch it opened last week or leave a second
 * pull request proposing the same sources. A submission never amends. A slug whose branch already exists is a
 * collision that the caller resolves by choosing another slug, so GitHub's refusal is allowed to surface rather than
 * quietly overwriting whatever the earlier branch was proposing.
 *
 * Nothing here fetches a third-party URL. The feed rules of spec §12 live in the fetcher and are not repeated: every
 * request this module makes goes to GitHub.
 */
import { createAppAuth } from '@octokit/auth-app'
import Bottleneck from 'bottleneck'
import { Octokit, RequestError } from 'octokit'

/** The one repository the App is installed on (spec §12). */
export const REPOSITORY = 'STiXzoOR/altshelf'

/** GitHub's own default, named so that a test can point the client at a stub instead. */
const GITHUB_API = 'https://api.github.com'

/** A full page of the pulls and issues lists. GitHub's maximum. */
const PAGE_SIZE = 100

/**
 * A thousand open pull requests is far more than this repository will ever carry, so the cap is never reached. It is
 * here so that a GitHub which keeps answering with a full page cannot spin a scheduled run forever.
 */
const MAX_PAGES = 10

/**
 * How far apart this client spaces its own write requests.
 *
 * Octokit's throttling plugin paces writes a second apart through one queue shared by every client in the process,
 * which is a full second per blob, tree, commit, ref, pull request and label — six seconds a submission, and every
 * concurrent submission waiting behind the last. A quarter of a second per instance stays well inside GitHub's
 * secondary limits for a handful of writes, and a limit, if one is ever hit, is retried once.
 */
const WRITE_SPACING_MS = 250

/** A non-executable file. The registry holds JSON and Markdown and nothing else. */
const FILE_MODE = '100644'

export interface AppCredentials {
  appId: string
  privateKey: string
  installationId: string
}

export interface AppClientOptions {
  /** `owner/name`. Defaults to the one installation. */
  repository?: string
  /** The caller's fetch, for a run that already has one to hand. */
  fetch?: typeof globalThis.fetch
  baseUrl?: string
}

export interface PullRequestInput {
  /** `source/<slug>` for a submission, `discovery/<date>` for a run. */
  branch: string
  title: string
  body: string
  labels: readonly string[]
  /** Path to content, both repository-relative. An empty string deletes. */
  files: ReadonlyMap<string, string>
  /** When an open pull request already exists on this branch, update it instead of failing. */
  amend?: boolean
}

export interface OpenedPullRequest {
  url: string
  number: number
}

export interface OpenPullRequest {
  number: number
  body: string
  branch: string
}

export interface IssueInput {
  title: string
  body: string
  labels: readonly string[]
}

export interface FoundIssue {
  number: number
  body: string
}

export interface UpsertedIssue {
  number: number
}

export interface AppClient {
  /** The cached installation token, for a caller that reads GitHub's API through the fetcher rather than Octokit. */
  installationToken(): Promise<string>
  openPullRequest(input: PullRequestInput): Promise<OpenedPullRequest>
  findOpenPullRequests(label: string): Promise<OpenPullRequest[]>
  findOpenIssue(title: string): Promise<FoundIssue | null>
  upsertIssue(input: IssueInput): Promise<UpsertedIssue>
  closeIssue(number: number): Promise<void>
}

/**
 * Every refusal from GitHub, carrying the call that caused it and nothing of Octokit's internals.
 *
 * A submit action rendering Octokit's own `RequestError` to a visitor would put the repository's shape and a stack on
 * screen, which rule 11 of the root instructions forbids; a scheduled workflow logging one buries the status in
 * noise. The original is kept as `cause` for whoever is reading the log.
 */
export class GitHubError extends Error {
  readonly status: number

  constructor(message: string, status: number, cause: unknown) {
    super(message, { cause })
    this.name = 'GitHubError'
    this.status = status
  }
}

interface FailedCall {
  method: string
  url: string
}

const pathOf = (url: string): string => (URL.canParse(url) ? new URL(url).pathname : url)

function refusal(error: unknown, call: FailedCall): GitHubError {
  if (error instanceof RequestError) {
    const message = `GitHub refused ${error.request.method} ${pathOf(error.request.url)} with ${error.status}.`
    return new GitHubError(message, error.status, error)
  }
  return new GitHubError(`GitHub refused ${call.method} ${pathOf(call.url)} before it answered.`, 0, error)
}

interface TreeEntry {
  path: string
  mode: typeof FILE_MODE
  type: 'blob'
  /** `null` removes the path from the tree, which is how a file is deleted in one commit. */
  sha: string | null
}

/** What this module reads back from a branch. Octokit types the route with the placeholder, not the escaped one. */
interface BranchHead {
  commit: { sha: string; commit: { tree: { sha: string } } }
}

interface PullSummary {
  number: number
  body: string | null
  head: { ref: string }
  labels: { name: string }[]
}

interface IssueSummary {
  number: number
  title: string
  body?: string | null
  /** Present when the row the issues endpoint returned is really a pull request. */
  pull_request?: unknown
}

export function appClient(credentials: AppCredentials, options: AppClientOptions = {}): AppClient {
  const [owner = '', repo = ''] = (options.repository ?? REPOSITORY).split('/')
  const target = { owner, repo }

  /**
   * One client, one installation token.
   *
   * `createAppAuth` mints the token from the JSON Web Token on the first call and caches it for the life of the
   * strategy, so a discovery run making sixty requests signs once. The JWT never leaves this module and never
   * authorises anything but the exchange.
   */
  const octokit = new Octokit({
    authStrategy: createAppAuth,
    auth: {
      appId: credentials.appId,
      privateKey: credentials.privateKey,
      installationId: credentials.installationId
    },
    baseUrl: options.baseUrl ?? GITHUB_API,
    request: { fetch: options.fetch ?? globalThis.fetch },
    throttle: {
      write: new Bottleneck.Group({ maxConcurrent: 1, minTime: WRITE_SPACING_MS }),
      onRateLimit: (_retryAfter: number, _request: object, _client: unknown, retryCount: number) => retryCount < 1,
      onSecondaryRateLimit: (_retryAfter: number, _request: object, _client: unknown, retryCount: number) =>
        retryCount < 1
    }
  })

  // The one seam. Registered last, so it wraps the retry plugin and the auth hook and sees whatever they give up on.
  octokit.hook.error('request', (error, failed) => {
    throw refusal(error, failed)
  })

  async function blobFor(content: string): Promise<string> {
    const blob = await octokit.request('POST /repos/{owner}/{repo}/git/blobs', {
      ...target,
      content,
      encoding: 'utf-8'
    })
    return blob.data.sha
  }

  async function treeFor(files: ReadonlyMap<string, string>): Promise<TreeEntry[]> {
    const entries: TreeEntry[] = []
    for (const [path, content] of files) {
      entries.push({
        path,
        mode: FILE_MODE,
        type: 'blob',
        sha: content === '' ? null : await blobFor(content)
      })
    }
    return entries
  }

  /** The number of the open pull request on this branch, or `null` when the branch has none. */
  async function openPullRequestOn(branch: string): Promise<number | null> {
    const found = await octokit.request('GET /repos/{owner}/{repo}/pulls', {
      ...target,
      state: 'open',
      head: `${owner}:${branch}`,
      per_page: 1
    })
    return found.data[0]?.number ?? null
  }

  async function listOpenPullRequests(): Promise<PullSummary[]> {
    const collected: PullSummary[] = []
    for (let page = 1; page <= MAX_PAGES; page += 1) {
      const response = await octokit.request('GET /repos/{owner}/{repo}/pulls', {
        ...target,
        state: 'open',
        per_page: PAGE_SIZE,
        page
      })
      collected.push(...response.data)
      if (response.data.length < PAGE_SIZE) {
        break
      }
    }
    return collected
  }

  /** The open issues, without the pull requests that GitHub's issues endpoint also returns. */
  async function listOpenIssues(): Promise<IssueSummary[]> {
    const collected: IssueSummary[] = []
    for (let page = 1; page <= MAX_PAGES; page += 1) {
      const response = await octokit.request('GET /repos/{owner}/{repo}/issues', {
        ...target,
        state: 'open',
        per_page: PAGE_SIZE,
        page
      })
      collected.push(...response.data.filter((row) => row.pull_request === undefined))
      if (response.data.length < PAGE_SIZE) {
        break
      }
    }
    return collected
  }

  async function openPullRequest(input: PullRequestInput): Promise<OpenedPullRequest> {
    const amending = input.amend === true ? await openPullRequestOn(input.branch) : null

    const repository = await octokit.request('GET /repos/{owner}/{repo}', { ...target })
    const defaultBranch = repository.data.default_branch
    // `{+branch}` keeps a slash a slash. The plain placeholder percent-encodes it, which addresses a ref that does
    // not exist — and every branch this client writes is `source/…` or `discovery/…`.
    const baseBranch = await octokit.request('GET /repos/{owner}/{repo}/branches/{+branch}', {
      ...target,
      branch: defaultBranch
    })
    const base = baseBranch.data as BranchHead

    const tree = await octokit.request('POST /repos/{owner}/{repo}/git/trees', {
      ...target,
      base_tree: base.commit.commit.tree.sha,
      tree: await treeFor(input.files)
    })
    const commit = await octokit.request('POST /repos/{owner}/{repo}/git/commits', {
      ...target,
      message: input.title,
      tree: tree.data.sha,
      parents: [base.commit.sha]
    })

    if (amending === null) {
      await octokit.request('POST /repos/{owner}/{repo}/git/refs', {
        ...target,
        ref: `refs/heads/${input.branch}`,
        sha: commit.data.sha
      })
    } else {
      // The rewrite is a force: the amended branch is a fresh commit on today's default branch, not a child of what
      // last week's run left there.
      await octokit.request('PATCH /repos/{owner}/{repo}/git/refs/{+ref}', {
        ...target,
        ref: `heads/${input.branch}`,
        sha: commit.data.sha,
        force: true
      })
    }

    const pull =
      amending === null
        ? await octokit.request('POST /repos/{owner}/{repo}/pulls', {
            ...target,
            head: input.branch,
            base: defaultBranch,
            title: input.title,
            body: input.body
          })
        : await octokit.request('PATCH /repos/{owner}/{repo}/pulls/{pull_number}', {
            ...target,
            pull_number: amending,
            title: input.title,
            body: input.body
          })

    // Replaces rather than adds, so an amended pull request carries exactly the labels this run asked for.
    await octokit.request('PUT /repos/{owner}/{repo}/issues/{issue_number}/labels', {
      ...target,
      issue_number: pull.data.number,
      labels: [...input.labels]
    })

    return { url: pull.data.html_url, number: pull.data.number }
  }

  async function findOpenPullRequests(label: string): Promise<OpenPullRequest[]> {
    const open = await listOpenPullRequests()
    return open
      .filter((pull) => pull.labels.some((applied) => applied.name === label))
      .map((pull) => ({ number: pull.number, body: pull.body ?? '', branch: pull.head.ref }))
  }

  async function findOpenIssue(title: string): Promise<FoundIssue | null> {
    const open = await listOpenIssues()
    const found = open.find((issue) => issue.title === title)
    return found === undefined ? null : { number: found.number, body: found.body ?? '' }
  }

  async function upsertIssue(input: IssueInput): Promise<UpsertedIssue> {
    const existing = await findOpenIssue(input.title)
    if (existing === null) {
      const created = await octokit.request('POST /repos/{owner}/{repo}/issues', {
        ...target,
        title: input.title,
        body: input.body,
        labels: [...input.labels]
      })
      return { number: created.data.number }
    }

    // The title is the identity, so it is not rewritten; the body and the labels are what a run has to say.
    await octokit.request('PATCH /repos/{owner}/{repo}/issues/{issue_number}', {
      ...target,
      issue_number: existing.number,
      body: input.body,
      labels: [...input.labels]
    })
    return { number: existing.number }
  }

  async function closeIssue(number: number): Promise<void> {
    await octokit.request('PATCH /repos/{owner}/{repo}/issues/{issue_number}', {
      ...target,
      issue_number: number,
      state: 'closed'
    })
  }

  /** The same token every request above carries, from the strategy's cache; a second call mints nothing. */
  async function installationToken(): Promise<string> {
    const authentication: unknown = await octokit.auth({ type: 'installation' })
    if (typeof authentication !== 'object' || authentication === null || !('token' in authentication)) {
      throw new GitHubError('GitHub refused the installation token exchange', 0, authentication)
    }
    return String(authentication.token)
  }

  return { installationToken, openPullRequest, findOpenPullRequests, findOpenIssue, upsertIssue, closeIssue }
}
