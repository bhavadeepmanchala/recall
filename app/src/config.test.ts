import { describe, expect, it } from 'vitest'
import { externalLinkProps, repoLink, REPO_URL } from './config'

describe('config', () => {
  it('exposes the canonical repository URL and builds sub-paths', () => {
    expect(REPO_URL).toBe('https://github.com/bhavadeepmanchala/recall')
    expect(repoLink('issues')).toBe('https://github.com/bhavadeepmanchala/recall/issues')
    expect(repoLink('/issues/1')).toBe('https://github.com/bhavadeepmanchala/recall/issues/1')
  })

  it('returns new-tab attributes for external links', () => {
    expect(externalLinkProps()).toEqual({ target: '_blank', rel: 'noreferrer' })
  })
})
