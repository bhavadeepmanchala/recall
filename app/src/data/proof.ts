import { STARTER_ISSUES } from './issues'
import { PLATFORMS } from './repository'
import { SHEETS } from '../lib/sheets'

export interface ProofStat {
  value: string
  label: string
}

export const PROOF_STATS: readonly ProofStat[] = [
  { value: String(PLATFORMS.length), label: 'coding platforms supported' },
  { value: String(SHEETS.length), label: 'starter sheet bundled in the repo' },
  { value: String(STARTER_ISSUES.length), label: 'open starter issues in docs/ISSUES.md' },
  { value: 'MIT', label: 'licence, free to fork and self-host' },
  { value: '0', label: 'accounts required — runs fully in your browser in demo mode' },
]
