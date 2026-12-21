import { createClient } from '@supabase/supabase-js'
import { pathToFileURL } from 'node:url'

const REQUIRED_ENV_VARS = [
  'VITE_SUPABASE_URL',
  'VITE_SUPABASE_ANON_KEY',
  'RLS_USER_A_EMAIL',
  'RLS_USER_A_PASSWORD',
  'RLS_USER_B_EMAIL',
  'RLS_USER_B_PASSWORD',
]

/**
 * Checks that all required environment variables are non-empty.
 * Returns the list of missing variable names without ever returning their values.
 */
export function getMissingEnvVars(env = process.env) {
  return REQUIRED_ENV_VARS.filter((name) => !env[name] || !String(env[name]).trim())
}

/**
 * Formats a single check result line.
 */
export function formatCheckResult(label, passed, detail = '') {
  const status = passed ? 'PASS' : 'FAIL'
  return detail ? `${status}: ${label} (${detail})` : `${status}: ${label}`
}

/**
 * Returns true only when every check in the list passed.
 */
export function allChecksPassed(results) {
  return results.length > 0 && results.every((r) => r.passed === true)
}

function makeClient(url, anonKey) {
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

async function main() {
  console.warn('WARNING: Run this script only against a dedicated test Supabase project, never production.')

  const missing = getMissingEnvVars(process.env)
  if (missing.length > 0) {
    console.error(`FAIL: Missing required environment variables: ${missing.join(', ')}`)
    process.exit(1)
  }

  const url = process.env.VITE_SUPABASE_URL
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY
  const userAEmail = process.env.RLS_USER_A_EMAIL
  const userAPassword = process.env.RLS_USER_A_PASSWORD
  const userBEmail = process.env.RLS_USER_B_EMAIL
  const userBPassword = process.env.RLS_USER_B_PASSWORD

  const clientA = makeClient(url, anonKey)
  const clientB = makeClient(url, anonKey)
  const anonClient = makeClient(url, anonKey)

  const results = []
  let createdProblemId = null
  let createdReviewLogId = null
  let userAId = null

  const record = (label, passed, detail = '') => {
    results.push({ label, passed })
    console.log(formatCheckResult(label, passed, detail))
  }

  try {
    const signInA = await clientA.auth.signInWithPassword({
      email: userAEmail,
      password: userAPassword,
    })
    if (signInA.error || !signInA.data.user) {
      record('(a) User A sign-in', false, signInA.error?.message ?? 'no user returned')
      return
    }
    userAId = signInA.data.user.id

    // (a) Signed in as A, insert a problem and a review log; A can read both.
    const insertProblem = await clientA
      .from('user_problems')
      .insert({
        user_id: userAId,
        platform: 'leetcode',
        problem_slug: `rls-verify-${Date.now()}`,
        title: 'RLS Verify Test Problem',
        difficulty: 'easy',
        topics: ['arrays'],
        next_review_at: new Date().toISOString(),
      })
      .select('id')
      .single()

    if (insertProblem.error || !insertProblem.data) {
      record('(a) User A insert & read user_problems and review_logs', false, insertProblem.error?.message ?? 'insert failed')
      return
    }
    createdProblemId = insertProblem.data.id

    const insertLog = await clientA
      .from('review_logs')
      .insert({
        user_id: userAId,
        problem_id: createdProblemId,
        rating: 'good',
      })
      .select('id')
      .single()

    if (insertLog.error || !insertLog.data) {
      record('(a) User A insert & read user_problems and review_logs', false, insertLog.error?.message ?? 'review_logs insert failed')
      return
    }
    createdReviewLogId = insertLog.data.id

    const readProblemA = await clientA.from('user_problems').select('id').eq('id', createdProblemId)
    const readLogA = await clientA.from('review_logs').select('id').eq('id', createdReviewLogId)
    const aCanRead =
      !readProblemA.error &&
      readProblemA.data?.length === 1 &&
      !readLogA.error &&
      readLogA.data?.length === 1
    record('(a) User A insert & read user_problems and review_logs', aCanRead)

    // Sign in as B
    const signInB = await clientB.auth.signInWithPassword({
      email: userBEmail,
      password: userBPassword,
    })
    if (signInB.error || !signInB.data.user) {
      record('(b) User B cannot read User A rows', false, signInB.error?.message ?? 'User B sign-in failed')
      return
    }

    // (b) Signed in as B, select on user_problems and review_logs returns no rows belonging to A.
    const bSelectProblems = await clientB.from('user_problems').select('id').eq('id', createdProblemId)
    const bSelectLogs = await clientB.from('review_logs').select('id').eq('id', createdReviewLogId)
    const bSeesNoARows =
      !bSelectProblems.error &&
      (bSelectProblems.data?.length ?? 0) === 0 &&
      !bSelectLogs.error &&
      (bSelectLogs.data?.length ?? 0) === 0
    record('(b) User B cannot read User A rows', bSeesNoARows)

    // (c) B trying to update or delete A's problem affects 0 rows.
    const bUpdate = await clientB
      .from('user_problems')
      .update({ title: 'Tampered' })
      .eq('id', createdProblemId)
      .select('id')
    const bDelete = await clientB
      .from('user_problems')
      .delete()
      .eq('id', createdProblemId)
      .select('id')
    const cAffectedZero =
      (bUpdate.data?.length ?? 0) === 0 &&
      (bDelete.data?.length ?? 0) === 0
    record('(c) User B update/delete on User A problem affects 0 rows', cAffectedZero)

    // (d) B inserting a row with A's user_id is rejected.
    const bInsertAsA = await clientB.from('user_problems').insert({
      user_id: userAId,
      platform: 'leetcode',
      problem_slug: `rls-verify-spoof-${Date.now()}`,
      title: 'Spoofed Problem',
      difficulty: 'easy',
      topics: ['arrays'],
      next_review_at: new Date().toISOString(),
    })
    record('(d) User B insert with User A user_id is rejected', Boolean(bInsertAsA.error))

    // (e) With no session, selects return no data or are denied.
    const anonProblems = await anonClient.from('user_problems').select('id').eq('id', createdProblemId)
    const anonLogs = await anonClient.from('review_logs').select('id').eq('id', createdReviewLogId)
    const anonBlocked =
      (Boolean(anonProblems.error) || (anonProblems.data?.length ?? 0) === 0) &&
      (Boolean(anonLogs.error) || (anonLogs.data?.length ?? 0) === 0)
    record('(e) Unauthenticated select returns no data or is denied', anonBlocked)
  } finally {
    // (f) Delete test rows at the end, even if a check fails.
    let cleanupOk = true
    if (createdReviewLogId) {
      const delLog = await clientA.from('review_logs').delete().eq('id', createdReviewLogId)
      if (delLog.error) cleanupOk = false
    }
    if (createdProblemId) {
      const delProblem = await clientA.from('user_problems').delete().eq('id', createdProblemId)
      if (delProblem.error) cleanupOk = false
    }
    record('(f) Cleanup test rows', cleanupOk)
  }

  process.exit(allChecksPassed(results) ? 0 : 1)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error('FAIL: Unexpected error:', err instanceof Error ? err.message : String(err))
    process.exit(1)
  })
}
