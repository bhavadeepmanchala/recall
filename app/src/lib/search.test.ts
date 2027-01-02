import { describe, expect, it } from 'vitest'
import { matchSnippet, searchPattern, splitMatches } from './search'

function pattern(query: string): RegExp {
  const result = searchPattern(query)
  if (!result) throw new Error('expected a pattern')
  return result
}

describe('searchPattern', () => {
  it('is null for a blank search', () => {
    expect(searchPattern('')).toBeNull()
    expect(searchPattern('   ')).toBeNull()
  })

  it.each(['a[i]', 'c++', '.*', '\\d', '(x|y)', '{2}', '^start$', 'why?', 'a/b-c'])('searches %s as typed', (query) => {
    expect(splitMatches(`see ${query} here`, pattern(query))).toEqual(['see ', query, ' here'])
    expect(pattern(query).test('see nothing here')).toBe(false)
  })
})

describe('splitMatches', () => {
  it('keeps the case of the text and finds every match', () => {
    expect(splitMatches('Map to map', pattern(' MAP '))).toEqual(['', 'Map', ' to ', 'map', ''])
  })
})

describe('matchSnippet', () => {
  it('returns a short text whole, and null without a match', () => {
    expect(matchSnippet('Hash map, one pass.', pattern('MAP'))).toBe('Hash map, one pass.')
    expect(matchSnippet('Hash map, one pass.', pattern('tree'))).toBeNull()
  })

  it('cuts a long text at words around the first match', () => {
    const text = `${'before '.repeat(200)}needle ${'after '.repeat(200)}`
    expect(matchSnippet(text, pattern('needle'))).toBe(`…before before needle${' after'.repeat(10)}…`)
  })

  it('keeps a text without spaces short and never splits an emoji', () => {
    const snippet = matchSnippet(`${'🙂'.repeat(100)}x${'🙂'.repeat(100)}`, pattern('x'))
    expect(snippet).toBe(`…${'🙂'.repeat(16)}x${'🙂'.repeat(64)}…`)
  })
})
