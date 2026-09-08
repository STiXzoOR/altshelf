import { appClient } from './github-app.ts'

/**
 * The token a snapshot download needs while this repository is private (ADR 0044).
 *
 * A release asset on a private repository answers 404 to an anonymous request, so the download has to authenticate
 * — verified on 2026-09-08. Two ways, in order:
 *
 * 1. `GH_TOKEN` or `GITHUB_TOKEN`, which Actions sets for every job and a contributor has from `gh auth token`.
 * 2. The App's own. A deployment already carries the App's id, key and installation for the submit flow, so it can
 *    mint an installation token and needs no secret of its own.
 *
 * Neither is required once the repository is public, and the caller treats `undefined` as an anonymous request.
 */
export interface CredentialEnvironment {
  GH_TOKEN?: string | undefined
  GITHUB_TOKEN?: string | undefined
  GITHUB_APP_ID?: string | undefined
  GITHUB_APP_PRIVATE_KEY?: string | undefined
  GITHUB_APP_INSTALLATION_ID?: string | undefined
}

/** Mints an installation token; taken as an argument so a test does not need the App's key. */
export type MintToken = (credentials: { appId: string; privateKey: string; installationId: string }) => Promise<string>

const mintWithApp: MintToken = async (credentials) => appClient(credentials).installationToken()

export async function snapshotCredential(
  environment: CredentialEnvironment,
  mint: MintToken = mintWithApp
): Promise<string | undefined> {
  const given = environment.GH_TOKEN ?? environment.GITHUB_TOKEN
  if (given !== undefined && given !== '') {
    return given
  }

  const appId = environment.GITHUB_APP_ID
  const privateKey = environment.GITHUB_APP_PRIVATE_KEY
  const installationId = environment.GITHUB_APP_INSTALLATION_ID
  if (
    appId === undefined ||
    appId === '' ||
    privateKey === undefined ||
    privateKey === '' ||
    installationId === undefined ||
    installationId === ''
  ) {
    return undefined
  }

  return mint({ appId, privateKey, installationId })
}
