import type { ReactNode } from 'react'

export interface PageHeaderProps {
  title: string
  id?: string
  /** Optional small label shown beside the title (e.g. "Demo data"). */
  badge?: ReactNode
  /** Right-aligned action controls (e.g. "Add problem"). */
  actions?: ReactNode
  /** Subtitle line(s) rendered under the title. */
  children?: ReactNode
}

export function PageHeader({ title, id, badge, actions, children }: PageHeaderProps) {
  return (
    <header className="mb-7 flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
      <title>{`${title} · Recall`}</title>
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 id={id} tabIndex={id ? -1 : undefined} className="font-title text-2xl outline-none sm:text-[2.125rem]">
            {title}
          </h1>
          {badge}
        </div>
        {children && <div className="text-sm text-muted">{children}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
