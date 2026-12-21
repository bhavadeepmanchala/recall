import { describe, expect, it } from 'vitest'
import { allChecksPassed, formatCheckResult, getMissingEnvVars } from './verify-rls.mjs'

describe('verify-rls helpers', () => {
  it('detects missing or blank required environment variables', () => {
    expect(getMissingEnvVars({})).toEqual([
      'VITE_SUPABASE_URL',
      'VITE_SUPABASE_ANON_KEY',
      'RLS_USER_A_EMAIL',
      'RLS_USER_A_PASSWORD',
      'RLS_USER_B_EMAIL',
      'RLS_USER_B_PASSWORD',
    ])

    expect(
      getMissingEnvVars({
        VITE_SUPABASE_URL: 'https://example.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'anon-key',
        RLS_USER_A_EMAIL: 'a@example.com',
        RLS_USER_A_PASSWORD: '   ',
        RLS_USER_B_EMAIL: 'b@example.com',
        RLS_USER_B_PASSWORD: 'secret',
      }),
    ).toEqual(['RLS_USER_A_PASSWORD'])

    expect(
      getMissingEnvVars({
        VITE_SUPABASE_URL: 'https://example.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'anon-key',
        RLS_USER_A_EMAIL: 'a@example.com',
        RLS_USER_A_PASSWORD: 'secret',
        RLS_USER_B_EMAIL: 'b@example.com',
        RLS_USER_B_PASSWORD: 'secret',
      }),
    ).toEqual([])
  })

  it('formats check result lines with PASS or FAIL', () => {
    expect(formatCheckResult('(a) User A read', true)).toBe('PASS: (a) User A read')
    expect(formatCheckResult('(b) User B read', false, 'unexpected row')).toBe(
      'FAIL: (b) User B read (unexpected row)',
    )
  })

  it('returns true only when all checks pass', () => {
    expect(allChecksPassed([])).toBe(false)
    expect(allChecksPassed([{ label: 'a', passed: true }])).toBe(true)
    expect(
      allChecksPassed([
        { label: 'a', passed: true },
        { label: 'b', passed: false },
      ]),
    ).toBe(false)
  })
})
