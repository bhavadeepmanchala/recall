/**
 * Creates the Supabase browser client once and only when supabase mode is active.
 * Uses only the public anon key; row-level security protects user data.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | null = null

export interface SupabaseEnv {
  VITE_SUPABASE_URL?: string
  VITE_SUPABASE_ANON_KEY?: string
}

/** Validates required Supabase env vars and throws a clear developer message if missing. */
export function readSupabaseConfig(env: SupabaseEnv = import.meta.env): { url: string; anonKey: string } {
  const url = env.VITE_SUPABASE_URL?.trim() ?? ''
  const anonKey = env.VITE_SUPABASE_ANON_KEY?.trim() ?? ''

  const missing: string[] = []
  if (!url) missing.push('VITE_SUPABASE_URL')
  if (!anonKey) missing.push('VITE_SUPABASE_ANON_KEY')

  if (missing.length > 0) {
    throw new Error(
      `Supabase mode is enabled, but ${missing.join(' and ')} ${missing.length === 1 ? 'is' : 'are'} missing. Set ${missing.join(' and ')} in app/.env.local, or set VITE_DATA_SOURCE=mock.`,
    )
  }

  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new Error('VITE_SUPABASE_URL must be a valid https:// or http:// URL. Fix it in app/.env.local.')
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('VITE_SUPABASE_URL must start with https:// or http://. Fix it in app/.env.local.')
  }

  return { url, anonKey }
}

/** Returns the singleton Supabase client, creating it on first call in supabase mode. */
export function getSupabaseClient(): SupabaseClient {
  if (!client) {
    const { url, anonKey } = readSupabaseConfig()
    client = createClient(url, anonKey)
  }
  return client
}
