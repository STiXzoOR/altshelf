import { describe, expect, it } from 'vitest'
import { hub } from '@/data/hub'

describe('the hub repository', () => {
  it('answers every question the hub asks, and no more', () => {
    // Deliberately a separate seam from `repository()`. Single-source mode has to satisfy that one and has no
    // answer to any of these, so keeping them apart is what stops the interface it must implement growing.
    expect(Object.keys(hub()).toSorted()).toEqual([
      'appChanges',
      'canonicalApp',
      'categories',
      'categoryFront',
      'directory',
      'directoryTotal',
      'emulators',
      'health',
      'instant',
      'lastIndexedAt',
      'news',
      'search',
      'shelves',
      'sourceChanges',
      'sourceIds',
      'sourceNewsChanges',
      'stats',
      'story',
      'storyChanges',
      'today',
      'topSources',
      'versions'
    ])
  })
})
