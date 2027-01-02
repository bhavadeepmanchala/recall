import { useCallback, useEffect, useState } from 'react'
import { repository, type Confidence, type NewProblem, type Problem, type ProblemPatch, type Rating } from '../data'
import { notifyProblemsChanged, notifyReviewCommitted, subscribeProblemCacheClear, subscribeProblemsChanged } from '../data/problemCache'
import { errorMessage } from '../lib/errors'

function sortProblems(problems: Problem[]): Problem[] {
  return [...problems].sort((a, b) => a.dueOn.localeCompare(b.dueOn) || a.title.localeCompare(b.title))
}

/**
 * The signed-in user's problems, with actions that keep the list in step with
 * the repository. Actions throw on failure, so callers can show the message
 * where the user is looking.
 */
export function useProblems() {
  const [problems, setProblems] = useState<Problem[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoadError(null)
    try {
      setProblems(await repository.listProblems())
    } catch (cause) {
      setLoadError(errorMessage(cause))
    }
  }, [])

  useEffect(() => {
    const unsubClear = subscribeProblemCacheClear(() => {
      setProblems(null)
      setLoadError(null)
    })
    const unsubChange = subscribeProblemsChanged(() => {
      void repository
        .listProblems()
        .then((list) => {
          setProblems(list)
          setLoadError(null)
        })
        .catch(() => {
          // Leave existing state; explicit actions surface errors.
        })
    })
    return () => {
      unsubClear()
      unsubChange()
    }
  }, [])

  useEffect(() => {
    let active = true
    repository
      .listProblems()
      .then((list) => {
        if (active) setProblems(list)
      })
      .catch((cause: unknown) => {
        if (active) setLoadError(errorMessage(cause))
      })
    return () => {
      active = false
    }
  }, [])

  const replace = (updated: Problem) =>
    setProblems((list) => (list ? sortProblems(list.map((p) => (p.id === updated.id ? updated : p))) : list))

  const add = useCallback(async (input: NewProblem, confidence: Confidence) => {
    const created = await repository.addProblem(input, confidence)
    setProblems((list) => sortProblems([...(list ?? []), created]))
    notifyProblemsChanged()
    return created
  }, [])

  const update = useCallback(async (id: string, patch: ProblemPatch) => {
    const updated = await repository.updateProblem(id, patch)
    replace(updated)
    notifyProblemsChanged()
    return updated
  }, [])

  const remove = useCallback(async (id: string) => {
    await repository.deleteProblem(id)
    setProblems((list) => (list ? list.filter((p) => p.id !== id) : list))
    notifyProblemsChanged()
  }, [])

  const review = useCallback(async (id: string, rating: Rating) => {
    const updated = await repository.reviewProblem(id, rating)
    notifyReviewCommitted()
    replace(updated)
    notifyProblemsChanged()
    return updated
  }, [])

  const editReview = useCallback(async (id: string, reviewId: string, rating: Rating, confidence?: Confidence) => {
    const updated = await repository.editReview(id, reviewId, rating, confidence)
    replace(updated)
    notifyProblemsChanged()
    return updated
  }, [])

  const deleteReview = useCallback(async (id: string, reviewId: string, confidence?: Confidence) => {
    const updated = await repository.deleteReview(id, reviewId, confidence)
    replace(updated)
    notifyProblemsChanged()
    return updated
  }, [])

  return { problems, loadError, reload: load, add, update, remove, review, editReview, deleteReview }
}
