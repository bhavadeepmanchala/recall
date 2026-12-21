import { useId, useState, type FormEvent } from 'react'
import { DIFFICULTIES, PLATFORM_LABELS, PLATFORMS, type Confidence, type Difficulty, type NewProblem, type Platform, type Problem } from '../../data'
import { LIMITS } from '../../data/validation'
import { cn } from '../../lib/cn'
import { errorMessage } from '../../lib/errors'
import { formatInterval } from '../../lib/format'
import { initialSchedule } from '../../lib/scheduler'
import { Button, Dialog, Input, Select, Textarea } from '../ui'

const platformOptions = PLATFORMS.map((value) => ({ value, label: PLATFORM_LABELS[value] }))
const difficultyOptions = DIFFICULTIES.map((value) => ({ value, label: value[0]?.toUpperCase() + value.slice(1) }))

const CONFIDENCE: { value: Confidence; label: string }[] = [
  { value: 'struggled', label: 'Struggled' },
  { value: 'okay', label: 'Okay' },
  { value: 'smooth', label: 'Smooth' },
]

interface FormState {
  title: string
  url: string
  platform: Platform
  topic: string
  difficulty: Difficulty
  notes: string
  confidence: Confidence
}

function initialState(problem?: Problem): FormState {
  return {
    title: problem?.title ?? '',
    url: problem?.url ?? '',
    platform: problem?.platform ?? 'leetcode',
    topic: problem?.topic ?? '',
    difficulty: problem?.difficulty ?? 'medium',
    notes: problem?.notes ?? '',
    confidence: 'okay',
  }
}

function linkError(url: string): string | undefined {
  const value = url.trim()
  if (!value) return undefined
  try {
    const parsed = new URL(value)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return undefined
  } catch {
    // Fall through to the message below.
  }
  return 'Enter a full link that starts with https://, or leave it empty.'
}

export type ProblemDialogProps =
  | { mode: 'add'; onSubmit: (input: NewProblem, confidence: Confidence) => Promise<unknown>; problem?: undefined }
  | { mode: 'edit'; problem: Problem; onSubmit: (input: NewProblem) => Promise<unknown> }

/**
 * Add or edit a problem. Mount it only while open (with a `key` per problem)
 * so each opening starts from fresh values.
 */
export function ProblemDialog(props: ProblemDialogProps & { onClose: () => void }) {
  const { mode, onClose } = props
  const [form, setForm] = useState(() => initialState(props.problem))
  const [errors, setErrors] = useState<{ title?: string; url?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const formId = useId()
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((current) => ({ ...current, [key]: value }))

  const previewDays = initialSchedule(form.confidence, '2000-01-01').intervalDays

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const nextErrors = {
      title: form.title.trim() ? undefined : 'Enter a title for the problem.',
      url: linkError(form.url),
    }
    setErrors(nextErrors)
    setFormError(null)
    if (nextErrors.title || nextErrors.url) {
      document.getElementById(`${formId}-${nextErrors.title ? 'title' : 'url'}`)?.focus()
      return
    }
    const input: NewProblem = {
      title: form.title,
      url: form.url,
      platform: form.platform,
      topic: form.topic,
      difficulty: form.difficulty,
      notes: form.notes,
    }
    setPending(true)
    try {
      if (props.mode === 'add') await props.onSubmit(input, form.confidence)
      else await props.onSubmit(input)
      onClose()
    } catch (cause) {
      setFormError(errorMessage(cause))
      setPending(false)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={mode === 'add' ? 'Add problem' : 'Edit problem'}
      description={mode === 'add' ? 'Log a problem you solved. Recall schedules the first review.' : undefined}
      className="max-w-xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} disabled={pending}>
            {mode === 'add' ? 'Add problem' : 'Save changes'}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={submit} className="flex flex-col gap-3">
        <Input
          id={`${formId}-title`}
          label="Title"
          value={form.title}
          onChange={(event) => set('title', event.target.value)}
          error={errors.title}
          maxLength={LIMITS.title}
          placeholder="Two Sum"
          autoComplete="off"
          // The dialog would otherwise open with focus on its Close button.
          autoFocus
          required
        />
        <Input
          id={`${formId}-url`}
          label="Link"
          type="url"
          inputMode="url"
          value={form.url}
          onChange={(event) => set('url', event.target.value)}
          error={errors.url}
          maxLength={LIMITS.url}
          placeholder="https://leetcode.com/problems/two-sum/ (optional)"
          autoComplete="off"
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <Select label="Platform" options={platformOptions} value={form.platform} onChange={(event) => set('platform', event.target.value as Platform)} />
          <Select label="Difficulty" options={difficultyOptions} value={form.difficulty} onChange={(event) => set('difficulty', event.target.value as Difficulty)} />
          <Input
            label="Topic"
            value={form.topic}
            onChange={(event) => set('topic', event.target.value)}
            placeholder="arrays, graphs, dp"
            maxLength={LIMITS.topic}
            autoComplete="off"
          />
        </div>
        <Textarea
          label="Notes"
          rows={2}
          value={form.notes}
          onChange={(event) => set('notes', event.target.value)}
          placeholder="Key idea, in your own words (optional)"
          maxLength={LIMITS.notes}
          className="min-h-0 py-2"
        />
        {mode === 'add' && (
          <fieldset className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <legend className="text-sm font-medium">How did it feel?</legend>
              <span className="tabular text-xs text-muted">{`First review in ${formatInterval(previewDays)}.`}</span>
            </div>
            <div className="grid grid-cols-3 overflow-hidden rounded-input border border-line bg-surface-2">
              {CONFIDENCE.map((option, index) => {
                const checked = form.confidence === option.value
                return (
                  <label
                    key={option.value}
                    className={cn(
                      'flex min-h-10 cursor-pointer items-center justify-center px-3 py-1.5 text-center text-sm font-medium transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-[-2px] has-[:focus-visible]:outline-highlight',
                      index > 0 && 'border-l border-line',
                      checked ? 'bg-highlight-soft text-highlight' : 'text-muted hover:text-text',
                    )}
                  >
                    <input
                      type="radio"
                      name={`${formId}-confidence`}
                      value={option.value}
                      checked={checked}
                      onChange={() => set('confidence', option.value)}
                      className="sr-only"
                    />
                    <span>{option.label}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        )}
        {formError && (
          <p role="alert" className="text-sm text-error">
            {formError}
          </p>
        )}
      </form>
    </Dialog>
  )
}
