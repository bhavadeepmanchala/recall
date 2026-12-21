import { useId, type TextareaHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'
import { Field } from './Field'
import { controlClasses, describedBy } from './fieldStyles'

export interface TextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label: string
  hint?: string
  error?: string
  id?: string
}

export function Textarea({ label, hint, error, id, className, rows = 3, ...props }: TextareaProps) {
  const autoId = useId()
  const textareaId = id ?? autoId
  return (
    <Field id={textareaId} label={label} hint={hint} error={error}>
      <textarea
        id={textareaId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(textareaId, hint, error)}
        className={cn(controlClasses, 'resize-y py-2.5 leading-relaxed', error ? 'border-error' : 'border-muted/70', className)}
        {...props}
      />
    </Field>
  )
}
