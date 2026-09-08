import { describe, expect, it, vi } from 'vitest'
import { type MintToken, snapshotCredential } from '../src/snapshot-credential.ts'

/**
 * A private repository's release answers 404 to an anonymous request (ADR 0044, verified 2026-09-08), so the
 * download authenticates. What matters is that it never needs a secret of its own: a deployment already carries
 * the App's credentials for the submit flow.
 */
const APP = {
  GITHUB_APP_ID: '4830527',
  GITHUB_APP_PRIVATE_KEY: '-----BEGIN RSA PRIVATE KEY-----\nnot a key\n-----END RSA PRIVATE KEY-----',
  GITHUB_APP_INSTALLATION_ID: '159055784'
}

const mint = vi.fn<MintToken>(async () => 'ghs_minted')

describe('the token a snapshot download uses', () => {
  it('takes the one the caller was given, which is what Actions and a contributor have', async () => {
    expect(await snapshotCredential({ GH_TOKEN: 'gho_given', ...APP }, mint)).toBe('gho_given')
    expect(mint).not.toHaveBeenCalled()
  })

  it('accepts GITHUB_TOKEN too, because that is what a job step is handed', async () => {
    expect(await snapshotCredential({ GITHUB_TOKEN: 'ghs_job' }, mint)).toBe('ghs_job')
  })

  it("mints the App's own when there is no token, so a deployment needs no secret of its own", async () => {
    expect(await snapshotCredential(APP, mint)).toBe('ghs_minted')
    expect(mint).toHaveBeenCalledWith({
      appId: APP.GITHUB_APP_ID,
      privateKey: APP.GITHUB_APP_PRIVATE_KEY,
      installationId: APP.GITHUB_APP_INSTALLATION_ID
    })
  })

  it('asks for nothing when neither is there, so a public repository needs no credential at all', async () => {
    expect(await snapshotCredential({}, mint)).toBeUndefined()
    expect(await snapshotCredential({ GH_TOKEN: '', GITHUB_APP_ID: '' }, mint)).toBeUndefined()
  })

  it('treats a half-configured App as none rather than minting from a blank key', async () => {
    expect(await snapshotCredential({ GITHUB_APP_ID: '4830527' }, mint)).toBeUndefined()
  })
})
