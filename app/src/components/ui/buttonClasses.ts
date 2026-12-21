import { cn } from '../../lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md'

const variants: Record<ButtonVariant, string> = {
  primary: 'rounded-pill bg-highlight text-highlight-ink hover:brightness-105',
  secondary: 'rounded-pill border border-line bg-transparent text-text hover:bg-surface-2',
  ghost: 'rounded-input bg-transparent text-muted hover:bg-surface-2 hover:text-text',
  danger: 'rounded-pill border border-hard/60 bg-transparent text-hard hover:bg-hard/10',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-11 px-3.5 text-sm lg:min-h-9 lg:px-3 lg:text-xs',
  md: 'min-h-11 px-5 text-sm',
}

/** Classes for anything that should look like a button, such as a router Link. */
export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string) {
  return cn(
    'inline-flex select-none items-center justify-center gap-2 font-medium whitespace-nowrap',
    'transition-[transform,background-color,filter,color] duration-150 ease-out active:scale-[0.97]',
    'disabled:pointer-events-none disabled:opacity-50',
    variants[variant],
    sizes[size],
    className,
  )
}
