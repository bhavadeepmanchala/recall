import { RepositoryError } from '../data/repository'

/** An error carrying a user-safe network/connection message. */
export class NetworkError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NetworkError'
  }
}

/** A message that is safe to show the user, for any thrown value. */
export function errorMessage(cause: unknown): string {
  if (cause instanceof RepositoryError || cause instanceof NetworkError) return cause.message
  return 'That didn’t go through. Check your connection and try again.'
}
