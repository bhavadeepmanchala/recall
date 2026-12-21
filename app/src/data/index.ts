/**
 * Picks the repository from VITE_DATA_SOURCE. Mock is the default so the app
 * runs with no account.
 */
import { MockRepository } from './mockRepository'
import { notifyProblemsChanged } from './problemCache'
import type { Repository } from './repository'
import { getSupabaseClient } from './supabaseClient'
import { SupabaseRepository } from './supabaseRepository'

export type DataSource = 'mock' | 'supabase'

export function resolveDataSource(value: string | undefined): DataSource {
  const source = (value ?? '').trim().toLowerCase()
  if (source === '' || source === 'mock') return 'mock'
  if (source === 'supabase') return 'supabase'
  throw new Error(`VITE_DATA_SOURCE must be "mock" or "supabase", got "${value}". Fix it in app/.env.local.`)
}

export function createRepository(source: DataSource): Repository {
  if (source === 'supabase') {
    return new SupabaseRepository(getSupabaseClient())
  }
  return new MockRepository()
}

export const dataSource = resolveDataSource(import.meta.env.VITE_DATA_SOURCE)
export const repository: Repository = createRepository(dataSource)

/** Resets demo data when running in mock mode and refreshes active hooks. */
export function resetDemoData(): boolean {
  if (!(repository instanceof MockRepository)) return false
  repository.resetDemoData()
  notifyProblemsChanged()
  return true
}

export * from './repository'
