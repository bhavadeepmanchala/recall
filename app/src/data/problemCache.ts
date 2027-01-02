/**
 * Lightweight invalidation signals so hooks holding user problem or review data
 * clear on sign-out/reset and stay in sync across components (e.g. shell badges).
 */
const clearListeners = new Set<() => void>()
const changeListeners = new Set<() => void>()
const reviewCommitListeners = new Set<() => void>()

export function subscribeProblemCacheClear(listener: () => void): () => void {
  clearListeners.add(listener)
  return () => {
    clearListeners.delete(listener)
  }
}

export function clearProblemCache(): void {
  for (const listener of clearListeners) listener()
}

export function subscribeProblemsChanged(listener: () => void): () => void {
  changeListeners.add(listener)
  return () => {
    changeListeners.delete(listener)
  }
}

export function notifyProblemsChanged(): void {
  for (const listener of changeListeners) listener()
}

/** Fired synchronously after a rating succeeds, in the same turn as replacing the problem. */
export function subscribeReviewCommitted(listener: () => void): () => void {
  reviewCommitListeners.add(listener)
  return () => {
    reviewCommitListeners.delete(listener)
  }
}

export function notifyReviewCommitted(): void {
  for (const listener of reviewCommitListeners) listener()
}
