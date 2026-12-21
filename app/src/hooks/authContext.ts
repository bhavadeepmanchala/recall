import { createContext } from 'react'
import type { DataSource } from '../data'
import type { Session } from '../data/repository'

export interface AuthContextValue {
  user: Session | null
  loading: boolean
  mode: DataSource
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<Session | null>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
