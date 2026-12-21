import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/cn'
import { PLATFORM_LABELS, type Difficulty, type Platform } from '../../data/repository'

export type BadgeTone = 'neutral' | 'highlight' | 'easy' | 'medium' | 'hard'

const tones: Record<BadgeTone, string> = {
  neutral: 'border-line text-muted',
  highlight: 'border-highlight/50 text-highlight',
  easy: 'border-easy/40 bg-easy/10 text-easy',
  medium: 'border-medium/40 bg-medium/10 text-medium',
  hard: 'border-hard/40 bg-hard/10 text-hard',
}

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
}

export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-input border px-2 py-0.5 text-xs leading-5 font-medium whitespace-nowrap',
        tones[tone],
        className,
      )}
      {...props}
    />
  )
}

const DIFFICULTY_LABELS: Record<Difficulty, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return <Badge tone={difficulty}>{DIFFICULTY_LABELS[difficulty]}</Badge>
}

export function PlatformBadge({ platform }: { platform: Platform }) {
  return <Badge tone="neutral">{PLATFORM_LABELS[platform]}</Badge>
}
