import { describe, expect, it } from 'vitest'
import { problemLinkKey } from './urls'

describe('problemLinkKey', () => {
  it.each([
    'https://leetcode.com/problems/two-sum/',
    'https://www.leetcode.com/problems/two-sum',
    'https://LeetCode.com/problems/two-sum/description/',
    'https://leetcode.com/problems/two-sum/?envType=study-plan#tab',
    'http://leetcode.com/problems/two-sum',
  ])('reduces %s to the same key', (url) => {
    expect(problemLinkKey(url)).toBe('leetcode.com/problems/two-sum')
  })

  it('keeps different problems apart', () => {
    expect(problemLinkKey('https://codeforces.com/problemset/problem/4/A')).not.toBe(problemLinkKey('https://codeforces.com/problemset/problem/4/B'))
  })
})
