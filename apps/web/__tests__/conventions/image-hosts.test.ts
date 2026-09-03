import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { IMAGE_HOSTS, isOptimisableImage } from '../../lib/image-hosts.ts'
import { fileFrom, hostsFromRegistry } from '../../scripts/sync-image-hosts.ts'

/**
 * `next/image` optimises only what `remotePatterns` names, and the alternative — `hostname: '**'` — makes
 * `/_next/image` an image proxy anybody can point at anything, through our domain and on our transform budget.
 * The allowlist is generated from the registry, so this is the test that stops it drifting from the sources we
 * actually carry.
 */

const root = join(import.meta.dirname, '../../')

describe('the image host allowlist', () => {
  it('is exactly what the registry yields', () => {
    expect(readFileSync(join(root, 'lib/image-hosts.ts'), 'utf8')).toBe(fileFrom(hostsFromRegistry()))
  })

  it('names no wildcard host, which would make the optimiser an open proxy', () => {
    for (const host of IMAGE_HOSTS) {
      expect(host).not.toContain('*')
    }
  })

  it('optimises artwork from a source we carry', () => {
    expect(isOptimisableImage('https://raw.githubusercontent.com/x/y/icon.png')).toBe(true)
  })

  it('passes artwork from anywhere else through untouched rather than refusing it', () => {
    // A publisher may serve icons from a CDN that is not the feed's host. `next/image` throws on a host it was
    // not configured for, and a source page that throws is worse than one with an unoptimised icon.
    expect(isOptimisableImage('https://cdn.unknown.invalid/icon.png')).toBe(false)
    expect(isOptimisableImage('not a url')).toBe(false)
    expect(isOptimisableImage(undefined)).toBe(false)
  })
})
